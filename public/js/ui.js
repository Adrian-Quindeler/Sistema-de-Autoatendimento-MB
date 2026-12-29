// Utilitários de interface compartilhados por todas as telas.
const UI = (() => {
	const formatoMoeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

	const icones = {
		ok: '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="m22 4-10 10-3-3"/>',
		erro: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
	};

	// Escapa texto vindo do banco ou do usuário antes de entrar no HTML
	function esc(valor) {
		return String(valor ?? "").replace(
			/[&<>"']/g,
			(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
		);
	}

	function moeda(valor) {
		return formatoMoeda.format(Number(valor) || 0);
	}

	// Minúsculas e sem acento, para busca
	function normalizar(texto) {
		return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
	}

	function foto(url, alt) {
		return `<img class="foto" src="${esc(url)}" alt="${esc(alt)}" loading="lazy" data-foto>`;
	}

	function estado(titulo, texto, acao = "") {
		return `<div class="estado"><p class="estado__titulo">${esc(titulo)}</p><p class="estado__texto">${esc(texto)}</p>${acao}</div>`;
	}

	// fetch do painel: sessão expirada volta para o login
	async function api(url, opcoes) {
		const response = await fetch(url, opcoes);
		if (response.status === 401) {
			window.location.href = "/";
			return new Promise(() => {}); // a página está saindo; não mostra erro
		}
		return response;
	}

	let avisos;
	let temporizador;
	function avisar(mensagem, tipo = "ok") {
		if (!avisos) {
			avisos = document.createElement("div");
			avisos.className = "avisos";
			avisos.setAttribute("role", "status");
			avisos.popover = "manual";
			document.body.appendChild(avisos);
		}
		// Reabre a cada aviso para ficar acima de qualquer diálogo aberto
		if (avisos.matches(":popover-open")) avisos.hidePopover();
		avisos.showPopover();
		avisos.innerHTML = `<div class="aviso aviso--${tipo}"><svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${icones[tipo]}</svg><span>${esc(mensagem)}</span></div>`;
		clearTimeout(temporizador);
		temporizador = setTimeout(() => {
			avisos.hidePopover();
			avisos.innerHTML = "";
		}, 5000);
	}

	function ocupado(botao, sim) {
		botao.disabled = sim;
		botao.setAttribute("aria-busy", String(sim));
	}

	// Botões com data-fechar e clique fora fecham o diálogo
	document.addEventListener("click", (e) => {
		if (e.target.closest("[data-fechar]") || e.target.matches("dialog.dialogo")) {
			if (e.target.matches("dialog.dialogo")) {
				const r = e.target.getBoundingClientRect();
				const dentro = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
				if (dentro) return;
			}
			e.target.closest("dialog").close();
		}
	});

	// Troca a imagem quebrada pelo substituto da marca
	document.addEventListener("error", (e) => {
		if (!e.target.matches?.("img[data-foto]")) return;
		const substituto = document.createElement("div");
		substituto.className = "foto foto--ausente";
		substituto.setAttribute("role", "img");
		substituto.setAttribute("aria-label", `${e.target.alt} (sem foto)`);
		e.target.replaceWith(substituto);
	}, true);

	return { api, esc, moeda, normalizar, foto, estado, avisar, ocupado };
})();
