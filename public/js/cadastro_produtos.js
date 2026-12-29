const LIMITE_IMAGEM = 5 * 1024 * 1024; // mesmo limite do servidor
const FORMATOS = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

const form = document.getElementById("product-form");
const arquivo = document.getElementById("imagem");
const area = document.getElementById("drop-area");
const previa = document.getElementById("preview-image");
const convite = document.getElementById("placeholder");
const dica = document.getElementById("imagem-dica");
const remover = document.getElementById("remove-file");
const erroImagem = document.getElementById("imagem-erro");
const TEXTO_DICA = dica.textContent;

function mostrarErroImagem(mensagem) {
	erroImagem.textContent = mensagem;
	erroImagem.hidden = !mensagem;
}

function mostrarPrevia(file) {
	if (previa.src) URL.revokeObjectURL(previa.src);
	if (file) previa.src = URL.createObjectURL(file);
	else previa.removeAttribute("src");
	previa.hidden = !file;
	convite.hidden = Boolean(file);
	remover.hidden = !file;
	dica.textContent = file ? file.name : TEXTO_DICA;
}

function limparImagem() {
	arquivo.value = "";
	mostrarPrevia(null);
}

arquivo.addEventListener("change", () => {
	const file = arquivo.files[0];
	if (!file) return limparImagem();

	const problema = !FORMATOS.includes(file.type)
		? "Formato não aceito. Escolha uma foto em JPG, PNG, WebP, GIF ou AVIF."
		: file.size > LIMITE_IMAGEM
			? "A foto passa de 5 MB. Escolha uma imagem menor."
			: "";
	mostrarErroImagem(problema);
	if (problema) limparImagem();
	else mostrarPrevia(file);
});

remover.addEventListener("click", () => {
	limparImagem();
	arquivo.focus();
});

["dragenter", "dragover"].forEach((evento) => area.addEventListener(evento, () => area.classList.add("envio--ativo")));
["dragleave", "drop"].forEach((evento) => area.addEventListener(evento, () => area.classList.remove("envio--ativo")));

async function enviarImagem(file, categoria) {
	const uploadData = new FormData();
	uploadData.append("imagem", file);
	uploadData.append("categoria", categoria);

	const response = await UI.api("/upload", { method: "POST", body: uploadData });
	const result = await response.json();
	if (!response.ok || !result.imageUrl) throw new Error(result.error || "URL da imagem não retornada pelo servidor");
	return result.imageUrl;
}

form.addEventListener("submit", async (e) => {
	e.preventDefault();

	const file = arquivo.files[0];
	if (!file) {
		mostrarErroImagem("Escolha uma foto para o produto.");
		arquivo.focus();
		return;
	}

	const botao = form.querySelector('[type="submit"]');
	const dados = new FormData(form);
	UI.ocupado(botao, true);

	try {
		const imagemUrl = await enviarImagem(file, dados.get("categoria"));
		const response = await UI.api("/api/produtos", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				nome: dados.get("nome").trim(),
				preco: parseFloat(dados.get("preco")),
				categoria: dados.get("categoria"),
				imagem_url: imagemUrl,
				quantidade_estoque: parseInt(dados.get("quantidade_estoque"), 10),
			}),
		});
		if (!response.ok) throw new Error(`HTTP ${response.status}`);

		form.reset();
		limparImagem();
		document.getElementById("nome").focus();
		UI.avisar("Produto cadastrado. Você já pode incluir outro.");
	} catch (error) {
		console.error("Erro ao cadastrar produto:", error);
		UI.avisar("Não foi possível cadastrar o produto. Os dados continuam na tela; tente de novo.", "erro");
	}
	UI.ocupado(botao, false);
});
