const busca = document.getElementById("search-input");
const resumo = document.getElementById("resumo");
const dialogo = document.getElementById("finalizar-dialogo");
const confirmar = document.getElementById("confirmar-finalizar");
let pedidos = [];
let pedidoAtual = null;

const lista = criarLista({
	porPagina: 10,
	linhas: htmlPedidos,
	vazio: () => pedidos.length
		? UI.estado("Nenhum pedido encontrado", "Confira o que foi digitado na busca.")
		: UI.estado("Nenhum pedido em aberto", "Os novos pedidos aparecem aqui. Use “Atualizar lista” para conferir."),
});

document.addEventListener("DOMContentLoaded", fetchPedidos);
document.getElementById("atualizar").addEventListener("click", fetchPedidos);
busca.addEventListener("input", () => filtrar(true));

// API que traz os pedidos do banco de dados
async function fetchPedidos() {
	lista.carregando();
	try {
		const result = await UI.api("/pedidos");
		if (!result.ok) throw new Error("Erro ao buscar pedidos");
		pedidos = await result.json();
		filtrar();
	} catch (err) {
		console.error(err);
		resumo.textContent = "Lista indisponível";
		lista.erro("Não foi possível carregar os pedidos");
	}
}

function filtrar(voltarAoInicio = false) {
	const termo = UI.normalizar(busca.value);
	const encontrados = pedidos.filter((p) => UI.normalizar(`${p.id} ${p.cliente} ${p.produtos}`).includes(termo));
	resumo.textContent = `${pedidos.length} ${pedidos.length === 1 ? "pedido aguardando" : "pedidos aguardando"}`;
	lista.mostrar(encontrados, { voltarAoInicio });
}

function htmlPedidos(itens) {
	return `
		<table class="tabela">
			<thead>
				<tr>
					<th scope="col">Cliente</th>
					<th scope="col">Produtos</th>
					<th scope="col">Pagamento</th>
					<th scope="col" class="numero">Valor</th>
					<th scope="col"><span class="visualmente-oculto">Ações</span></th>
				</tr>
			</thead>
			<tbody>
				${itens.map((pedido) => `
					<tr>
						<td data-rotulo="Cliente"><div><p class="pedido__cliente">${UI.esc(pedido.cliente)}</p><p class="pedido__numero">Pedido ${UI.esc(pedido.id)}</p></div></td>
						<td data-rotulo="Produtos"><div>${UI.esc(pedido.produtos).replace(/\n/g, "<br>")}</div></td>
						<td data-rotulo="Pagamento">${pedido.pago
							? '<span class="etiqueta etiqueta--sucesso">Pago</span>'
							: '<span class="etiqueta etiqueta--alerta">Não pago</span>'}</td>
						<td data-rotulo="Valor" class="numero tabela__forte">${UI.moeda(pedido.valor)}</td>
						<td class="tabela__celula-acoes"><div class="tabela__acoes">
							<button type="button" class="btn btn--primario" data-finalizar="${UI.esc(pedido.id)}" aria-label="Finalizar pedido ${UI.esc(pedido.id)}">Finalizar</button>
						</div></td>
					</tr>
				`).join("")}
			</tbody>
		</table>
	`;
}

document.getElementById("lista").addEventListener("click", (e) => {
	if (e.target.closest("[data-recarregar]")) return fetchPedidos();
	const botao = e.target.closest("[data-finalizar]");
	if (!botao) return;

	pedidoAtual = pedidos.find((p) => String(p.id) === botao.dataset.finalizar);
	document.getElementById("finalizar-texto").textContent =
		`O pedido ${pedidoAtual.id}, de ${pedidoAtual.cliente}, sairá da lista de pedidos em aberto.`;
	document.getElementById("finalizar-alerta").hidden = Boolean(pedidoAtual.pago);
	dialogo.showModal();
});

confirmar.addEventListener("click", async () => {
	const { id } = pedidoAtual;
	UI.ocupado(confirmar, true);
	try {
		const response = await UI.api(`/pedidos/${id}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
		});
		if (!response.ok) throw new Error("Erro ao finalizar o pedido");
		pedidos = pedidos.filter((p) => p.id !== id);
		filtrar();
		dialogo.close();
		UI.avisar(`Pedido ${id} finalizado.`);
	} catch (error) {
		console.error("Erro na requisição:", error);
		UI.avisar("Não foi possível finalizar o pedido. Tente de novo.", "erro");
	}
	UI.ocupado(confirmar, false);
});
