// Menu do painel: uma única fonte para todas as telas administrativas.
(() => {
	const itens = [
		["/index", "Painel", '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'],
		["/gerenciamento_produtos", "Produtos", '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>'],
		["/tela_pedidos", "Pedidos", '<path d="M9 3h6v4H9zM15 5h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3M8 12h8M8 16h5"/>'],
		["/tela_inicial", "Vendas", '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>'],
	];
	const icone = (d) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

	// O cadastro faz parte da seção de produtos
	const rota = location.pathname.replace(/\/$/, "");
	const atual = rota === "/cadastro_produtos" ? "/gerenciamento_produtos" : rota;

	document.getElementById("menu").innerHTML = `
		<div class="lateral__marca"><img src="/imagens/MariaBonita.png" alt="" width="52" height="52"><span>Maria Bonita</span></div>
		<nav class="lateral__nav" aria-label="Menu principal">
			${itens.map(([href, nome, d]) => `<a class="lateral__link" href="${href}"${href === atual ? ' aria-current="page"' : ""}>${icone(d)}${nome}</a>`).join("")}
		</nav>
		<div class="lateral__rodape">
			<a class="lateral__link" href="/">${icone('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>')}Sair</a>
		</div>`;
})();
