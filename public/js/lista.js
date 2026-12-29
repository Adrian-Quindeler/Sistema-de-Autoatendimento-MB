// Lista paginada usada nas telas de pedidos e de produtos.
// linhas(itens) devolve o HTML da tabela com os itens da página atual.
function criarLista({ porPagina, linhas, vazio }) {
	const lista = document.getElementById("lista");
	const paginacao = document.getElementById("paginacao");
	const info = document.getElementById("pagination-info");
	const anterior = document.getElementById("prev-page");
	const proxima = document.getElementById("next-page");
	let itens = [];
	let pagina = 1;

	function desenhar() {
		const paginas = Math.max(1, Math.ceil(itens.length / porPagina));
		pagina = Math.min(pagina, paginas);
		lista.setAttribute("aria-busy", "false");
		lista.innerHTML = itens.length
			? linhas(itens.slice((pagina - 1) * porPagina, pagina * porPagina))
			: vazio();
		paginacao.hidden = paginas === 1;
		info.textContent = `Página ${pagina} de ${paginas}`;
		anterior.disabled = pagina === 1;
		proxima.disabled = pagina === paginas;
	}

	function irPara(novaPagina) {
		pagina = novaPagina;
		desenhar();
		window.scrollTo({ top: 0 });
	}

	anterior.addEventListener("click", () => irPara(pagina - 1));
	proxima.addEventListener("click", () => irPara(pagina + 1));

	return {
		mostrar(novosItens, { voltarAoInicio = false } = {}) {
			itens = novosItens;
			if (voltarAoInicio) pagina = 1;
			desenhar();
		},
		carregando() {
			lista.setAttribute("aria-busy", "true");
			lista.innerHTML = `<div class="lista__carregando">${'<div class="esqueleto"></div>'.repeat(5)}</div>`;
			paginacao.hidden = true;
		},
		erro(titulo) {
			lista.setAttribute("aria-busy", "false");
			lista.innerHTML = UI.estado(titulo, "Verifique a conexão com o servidor e tente de novo.",
				'<button type="button" class="btn btn--primario" data-recarregar>Tentar de novo</button>');
			paginacao.hidden = true;
		},
	};
}
