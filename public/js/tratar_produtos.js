const CATEGORIAS = [
    { tipo: 'Comida', titulo: 'Comidas' },
    { tipo: 'Bebida', titulo: 'Bebidas' },
    { tipo: 'Doce', titulo: 'Doces' },
    { tipo: 'Combo', titulo: 'Combos' },
];

const ICONE_MAIS = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const ICONE_MENOS = '<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>';

const cardapio = document.getElementById('cardapio');
const filtros = document.getElementById('categorias');
const busca = document.getElementById('busca');
const semResultado = document.getElementById('sem-resultado');
let categoriaAtiva = '';

document.addEventListener('DOMContentLoaded', () => {
    const cliente = sessionStorage.getItem('cliente') || localStorage.getItem('cliente');
    if (cliente) document.getElementById('user-name').textContent = cliente;

    configurarAcoes();
    atualizarBarra();
    carregarCardapio();
});

function lerCarrinho() {
    return JSON.parse(sessionStorage.getItem('cart')) || {};
}

// Carrega todas as categorias; as vazias não aparecem
async function carregarCardapio() {
    semResultado.innerHTML = '';
    filtros.innerHTML = '';
    cardapio.setAttribute('aria-busy', 'true');
    cardapio.innerHTML = `<div class="produtos">${'<div class="esqueleto produto__esqueleto"></div>'.repeat(8)}</div>`;

    const respostas = await Promise.allSettled(CATEGORIAS.map(async ({ tipo }) => {
        const response = await fetch(`/api/produtos/categoria/${tipo}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    }));

    const falhas = respostas.filter((r) => r.status === 'rejected');
    falhas.forEach((r) => console.error('Erro ao carregar produtos:', r.reason));

    const secoes = CATEGORIAS
        .map((categoria, i) => ({ ...categoria, produtos: respostas[i].value || [] }))
        .filter((categoria) => categoria.produtos.length > 0);

    cardapio.setAttribute('aria-busy', 'false');

    if (secoes.length === 0) {
        cardapio.innerHTML = falhas.length > 0
            ? UI.estado('Não conseguimos abrir o cardápio', 'Tente de novo ou chame um atendente.',
                '<button type="button" class="btn btn--primario" data-recarregar>Tentar de novo</button>')
            : UI.estado('Cardápio em preparação', 'Ainda não há produtos disponíveis. Fale com um atendente.');
        return;
    }

    if (falhas.length > 0) UI.avisar('Alguns produtos não carregaram. Atualize a página para ver todos.', 'erro');

    categoriaAtiva = '';
    filtros.innerHTML = [{ tipo: '', titulo: 'Todos' }, ...secoes].map(({ tipo, titulo }) =>
        `<button type="button" class="categorias__opcao" data-categoria="${tipo}" aria-pressed="${tipo === ''}">${titulo}</button>`
    ).join('');

    cardapio.innerHTML = secoes.map(({ tipo, titulo, produtos }) => `
        <section class="categoria" data-categoria="${tipo}">
            <h2 class="categoria__titulo">${titulo}</h2>
            <div class="produtos">${produtos.map(htmlProduto).join('')}</div>
        </section>
    `).join('');

    cardapio.querySelectorAll('.produto').forEach(atualizarProduto);
    filtrar();
}

function htmlProduto(produto) {
    return `
        <article class="produto" data-name="${UI.esc(produto.nome)}" data-price="${UI.esc(produto.preco)}">
            <div class="produto__foto">${UI.foto(produto.imagem_url, produto.nome)}</div>
            <div class="produto__dados">
                <h3 class="produto__nome">${UI.esc(produto.nome)}</h3>
                <p class="produto__preco">${UI.moeda(produto.preco)}</p>
            </div>
            <div class="produto__acoes"></div>
        </article>
    `;
}

// Mostra "Adicionar" ou o seletor de quantidade, conforme o carrinho
function atualizarProduto(card) {
    const nome = card.dataset.name;
    const quantidade = lerCarrinho()[nome]?.quantity || 0;
    const acoes = card.querySelector('.produto__acoes');
    const nomeSeguro = UI.esc(nome);
    const passoEmFoco = acoes.contains(document.activeElement) ? document.activeElement.dataset.passo : null;

    card.classList.toggle('produto--escolhido', quantidade > 0);
    acoes.innerHTML = quantidade > 0
        ? `<button type="button" class="produto__passo" data-passo="-1" aria-label="Remover um: ${nomeSeguro}">${ICONE_MENOS}</button>
           <span class="produto__quantidade"><span class="visualmente-oculto">Quantidade: </span>${quantidade}</span>
           <button type="button" class="produto__passo" data-passo="1" aria-label="Adicionar mais um: ${nomeSeguro}">${ICONE_MAIS}</button>`
        : `<button type="button" class="produto__adicionar" data-passo="1" aria-label="Adicionar ${nomeSeguro}">${ICONE_MAIS} Adicionar</button>`;

    // Redesenhar os botões não pode tirar o foco de quem usa teclado
    if (passoEmFoco) {
        (acoes.querySelector(`[data-passo="${passoEmFoco}"]`) || acoes.querySelector('button')).focus();
    }
}

function mudarQuantidade(card, passo) {
    const { name, price } = card.dataset;
    const cart = lerCarrinho();
    const quantidade = (cart[name]?.quantity || 0) + passo;

    if (quantidade > 0) {
        cart[name] = { price, quantity: quantidade };
    } else {
        delete cart[name];
    }

    sessionStorage.setItem('cart', JSON.stringify(cart));
    atualizarProduto(card);
    atualizarBarra();
}

function atualizarBarra() {
    const itens = Object.values(lerCarrinho());
    const quantidade = itens.reduce((soma, item) => soma + item.quantity, 0);
    const total = itens.reduce((soma, item) => soma + item.quantity * parseFloat(item.price), 0);

    document.getElementById('cart-count').textContent = `${quantidade} ${quantidade === 1 ? 'item' : 'itens'}`;
    document.getElementById('cart-total').textContent = UI.moeda(total);
    document.getElementById('checkout').disabled = quantidade === 0;
}

function filtrar() {
    const termo = UI.normalizar(busca.value);
    let visiveis = 0;

    cardapio.querySelectorAll('.categoria').forEach((secao) => {
        const daCategoria = !categoriaAtiva || secao.dataset.categoria === categoriaAtiva;
        let naSecao = 0;
        secao.querySelectorAll('.produto').forEach((card) => {
            const mostrar = daCategoria && UI.normalizar(card.dataset.name).includes(termo);
            card.hidden = !mostrar;
            if (mostrar) naSecao += 1;
        });
        secao.hidden = naSecao === 0;
        visiveis += naSecao;
    });

    const temCardapio = cardapio.querySelector('.produto');
    semResultado.innerHTML = temCardapio && visiveis === 0
        ? UI.estado('Nenhum produto encontrado', 'Confira o nome digitado ou veja o cardápio completo.',
            '<button type="button" class="btn btn--primario" data-limpar>Ver cardápio completo</button>')
        : '';
}

function escolherCategoria(categoria) {
    categoriaAtiva = categoria;
    filtros.querySelectorAll('[data-categoria]').forEach((opcao) => {
        opcao.setAttribute('aria-pressed', String(opcao.dataset.categoria === categoria));
    });
    filtrar();
}

function configurarAcoes() {
    // Tocar em qualquer parte do cartão adiciona um item
    cardapio.addEventListener('click', (e) => {
        if (e.target.closest('[data-recarregar]')) return carregarCardapio();
        const card = e.target.closest('.produto');
        if (!card) return;
        const botao = e.target.closest('[data-passo]');
        // Toque entre os botões de quantidade não deve somar por engano
        if (!botao && e.target.closest('.produto__acoes')) return;
        mudarQuantidade(card, botao ? Number(botao.dataset.passo) : 1);
    });

    filtros.addEventListener('click', (e) => {
        const opcao = e.target.closest('[data-categoria]');
        if (opcao) escolherCategoria(opcao.dataset.categoria);
    });

    busca.addEventListener('input', filtrar);

    semResultado.addEventListener('click', (e) => {
        if (!e.target.closest('[data-limpar]')) return;
        busca.value = '';
        escolherCategoria('');
        busca.focus();
    });

    document.getElementById('checkout').addEventListener('click', () => {
        window.location.href = '/tela_pagamento';
    });

    document.getElementById('cancelButton').addEventListener('click', () => {
        document.getElementById('cancelar-dialogo').showModal();
    });

    document.getElementById('backButton').addEventListener('click', () => {
        if (Object.keys(lerCarrinho()).length > 0) {
            document.getElementById('voltar-dialogo').showModal();
        } else {
            window.location.href = '/tela_inicial';
        }
    });

    document.getElementById('confirmar-cancelar').addEventListener('click', () => {
        sessionStorage.removeItem('cart');
        sessionStorage.removeItem('preferencia');
        sessionStorage.removeItem('cliente');
        localStorage.removeItem('cliente');
        window.location.href = '/tela_inicial';
    });

    document.getElementById('confirmar-voltar').addEventListener('click', () => {
        sessionStorage.removeItem('cart');
        sessionStorage.removeItem('preferencia');
        window.location.href = '/tela_inicial';
    });
}
