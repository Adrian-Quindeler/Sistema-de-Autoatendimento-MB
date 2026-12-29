document.addEventListener("DOMContentLoaded", () => {
	carregarTotais();
	carregarAbertos();
});

function preencher(id, texto) {
	document.getElementById(id).textContent = texto;
}

async function buscar(url) {
	const response = await UI.api(url);
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	return response.json();
}

// Totais dos pedidos finalizados
async function carregarTotais() {
	try {
		const [resultado] = await buscar("/pedidos/total"); // a API retorna um array com uma linha
		const pedidos = Number(resultado?.total_pedidos) || 0;
		const valor = Number(resultado?.valor_total) || 0;
		preencher("kpi-receita", UI.moeda(valor));
		preencher("kpi-vendas", pedidos.toLocaleString("pt-BR"));
		preencher("kpi-medio", pedidos ? UI.moeda(valor / pedidos) : "—");
	} catch (error) {
		console.error("Erro ao carregar totais:", error);
		// Traço em vez de zero: a falha não pode parecer um dia sem vendas
		["kpi-receita", "kpi-vendas", "kpi-medio"].forEach((id) => preencher(id, "—"));
		UI.avisar("Não foi possível carregar os indicadores. Atualize a página.", "erro");
	}
}

async function carregarAbertos() {
	try {
		preencher("kpi-abertos", (await buscar("/pedidos")).length.toLocaleString("pt-BR"));
	} catch (error) {
		console.error("Erro ao carregar pedidos em aberto:", error);
		preencher("kpi-abertos", "—");
	}
}
