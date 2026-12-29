const ESTOQUE_BAIXO = 5;

const ORDENS = {
	"name-asc": (a, b) => a.nome.localeCompare(b.nome, "pt-BR"),
	"name-desc": (a, b) => b.nome.localeCompare(a.nome, "pt-BR"),
	"price-asc": (a, b) => a.preco - b.preco,
	"price-desc": (a, b) => b.preco - a.preco,
};

const campo = (id) => document.getElementById(id);
const busca = campo("search-input");
const filtroCategoria = campo("category-filter");
const filtroOrdem = campo("sort-filter");
const modalEdicao = campo("product-modal");
const modalExclusao = campo("confirm-delete-modal");
let produtos = [];
let produtoAtual = null;

const lista = criarLista({
	porPagina: 10,
	linhas: htmlProdutos,
	vazio: () => produtos.length
		? UI.estado("Nenhum produto encontrado", "Mude a busca ou limpe os filtros para ver os outros produtos.")
		: UI.estado("Nenhum produto cadastrado", "Cadastre o primeiro produto para montar o cardápio.",
			'<a class="btn btn--primario" href="/cadastro_produtos">Novo produto</a>'),
});

document.addEventListener("DOMContentLoaded", fetchProducts);
busca.addEventListener("input", () => filtrar(true));
filtroCategoria.addEventListener("change", () => filtrar(true));
filtroOrdem.addEventListener("change", () => filtrar(true));
campo("clear-filters").addEventListener("click", () => {
	busca.value = "";
	filtroCategoria.value = "";
	filtroOrdem.value = "name-asc";
	filtrar(true);
});

// API que traz os produtos do banco de dados
async function fetchProducts() {
	if (!produtos.length) lista.carregando();
	try {
		const result = await UI.api("/api/produtos");
		if (!result.ok) throw new Error("Erro ao buscar produtos");
		produtos = await result.json();
		filtrar();
	} catch (err) {
		console.error(err);
		campo("resumo").textContent = "Lista indisponível";
		lista.erro("Não foi possível carregar os produtos");
	}
}

function filtrar(voltarAoInicio = false) {
	const termo = UI.normalizar(busca.value);
	const encontrados = produtos
		.filter((p) => !filtroCategoria.value || p.categoria === filtroCategoria.value)
		.filter((p) => UI.normalizar(p.nome).includes(termo))
		.sort(ORDENS[filtroOrdem.value]);
	const total = `${produtos.length} ${produtos.length === 1 ? "produto" : "produtos"}`;
	campo("resumo").textContent = encontrados.length === produtos.length
		? `${total} no cardápio`
		: `${encontrados.length} de ${total}`;
	lista.mostrar(encontrados, { voltarAoInicio });
}

function htmlEstoque(quantidade) {
	if (quantidade <= 0) return '<span class="etiqueta etiqueta--erro">Sem estoque</span>';
	if (quantidade <= ESTOQUE_BAIXO) return `<span class="etiqueta etiqueta--alerta">${quantidade} un., acabando</span>`;
	return `${quantidade} un.`;
}

function htmlProdutos(itens) {
	return `
		<table class="tabela">
			<thead>
				<tr>
					<th scope="col">Produto</th>
					<th scope="col">Categoria</th>
					<th scope="col" class="numero">Preço</th>
					<th scope="col" class="numero">Estoque</th>
					<th scope="col"><span class="visualmente-oculto">Ações</span></th>
				</tr>
			</thead>
			<tbody>
				${itens.map((produto) => `
					<tr>
						<td><div class="item"><div class="item__foto">${UI.foto(produto.imagem_url, "")}</div><span class="tabela__forte">${UI.esc(produto.nome)}</span></div></td>
						<td data-rotulo="Categoria">${UI.esc(produto.categoria)}</td>
						<td data-rotulo="Preço" class="numero">${UI.moeda(produto.preco)}</td>
						<td data-rotulo="Estoque" class="numero">${htmlEstoque(Number(produto.quantidade_estoque))}</td>
						<td class="tabela__celula-acoes"><div class="tabela__acoes">
							<button type="button" class="btn btn--secundario" data-editar="${UI.esc(produto.id)}" aria-label="Editar ${UI.esc(produto.nome)}">Editar</button>
							<button type="button" class="btn btn--secundario" data-excluir="${UI.esc(produto.id)}" aria-label="Excluir ${UI.esc(produto.nome)}">Excluir</button>
						</div></td>
					</tr>
				`).join("")}
			</tbody>
		</table>
	`;
}

campo("lista").addEventListener("click", (e) => {
	if (e.target.closest("[data-recarregar]")) return fetchProducts();
	const botao = e.target.closest("[data-editar], [data-excluir]");
	if (!botao) return;
	const { editar, excluir } = botao.dataset;
	if (editar) abrirEdicao(editar);
	else abrirExclusao(excluir);
});

function abrirExclusao(id) {
	produtoAtual = produtos.find((p) => String(p.id) === id);
	campo("confirm-delete-message").textContent =
		`“${produtoAtual.nome}” e a foto dele serão apagados do cardápio. Não é possível desfazer.`;
	modalExclusao.showModal();
}

// Busca o produto de novo para editar sempre os dados atuais do banco
async function abrirEdicao(id) {
	try {
		const response = await UI.api(`/api/produtos/id/${id}`);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		[produtoAtual] = await response.json();
		if (!produtoAtual) throw new Error("Produto não encontrado");
	} catch (error) {
		console.error("Erro ao abrir produto:", error);
		UI.avisar("Não foi possível abrir o produto. Atualize a página.", "erro");
		return;
	}
	campo("product-name").value = produtoAtual.nome;
	campo("product-category").value = produtoAtual.categoria;
	campo("product-price").value = produtoAtual.preco;
	campo("product-stock").value = produtoAtual.quantidade_estoque;
	campo("image-preview").innerHTML = UI.foto(produtoAtual.imagem_url, `Foto de ${produtoAtual.nome}`);
	modalEdicao.showModal();
}

campo("product-form").addEventListener("submit", async (e) => {
	e.preventDefault();
	const botao = e.submitter || e.target.querySelector('[type="submit"]');
	UI.ocupado(botao, true);
	try {
		const update = await UI.api(`/api/produtos/${produtoAtual.id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				nome: campo("product-name").value.trim(),
				categoria: campo("product-category").value,
				preco: parseFloat(campo("product-price").value),
				quantidade_estoque: parseInt(campo("product-stock").value, 10),
				imagem_url: produtoAtual.imagem_url,
			}),
		});
		if (!update.ok) throw new Error(`HTTP ${update.status}`);
		modalEdicao.close();
		UI.avisar("Produto atualizado.");
		fetchProducts();
	} catch (error) {
		console.error("Erro ao atualizar produto:", error);
		UI.avisar("Não foi possível salvar. Suas alterações continuam na tela; tente de novo.", "erro");
	}
	UI.ocupado(botao, false);
});

campo("confirm-delete").addEventListener("click", async (e) => {
	const botao = e.currentTarget;
	UI.ocupado(botao, true);
	try {
		const response = await UI.api(`/api/produtos/${produtoAtual.id}`, {
			method: "DELETE",
			headers: { "Content-Type": "application/json" },
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		modalExclusao.close();
		UI.avisar("Produto excluído.");
		fetchProducts();
	} catch (error) {
		console.error("Erro ao excluir produto:", error);
		UI.avisar("Não foi possível excluir o produto. Tente de novo.", "erro");
	}
	UI.ocupado(botao, false);
});
