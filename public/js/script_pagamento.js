document.addEventListener('DOMContentLoaded', () => {
    const cart = JSON.parse(sessionStorage.getItem('cart')) || {};
    const itens = Object.entries(cart);
    const resumo = document.getElementById('resumo');

    document.getElementById('cancelar').addEventListener('click', () => {
        document.getElementById('cancelar-dialogo').showModal();
    });
    document.getElementById('confirmar-cancelar').addEventListener('click', () => {
        sessionStorage.clear();
        localStorage.removeItem('cliente');
        window.location.href = '/tela_inicial';
    });

    if (itens.length === 0) {
        document.getElementById('pagamento').classList.add('pagamento--vazio');
        document.getElementById('orientacao').hidden = true;
        document.getElementById('metodos').hidden = true;
        document.getElementById('barra').hidden = true;
        resumo.innerHTML = UI.estado('Seu pedido está vazio', 'Escolha os produtos no cardápio para continuar.',
            '<a class="btn btn--primario btn--grande" href="/tela_compras">Ver cardápio</a>');
        return;
    }

    const total = itens.reduce((soma, [, item]) => soma + parseFloat(item.price) * item.quantity, 0);

    resumo.innerHTML = `
        <ul>
            ${itens.map(([nome, item]) => `
                <li class="comanda__item">
                    <span class="comanda__nome">${UI.esc(nome)}</span>
                    <span class="comanda__valor">${UI.moeda(parseFloat(item.price) * item.quantity)}</span>
                    <span class="comanda__detalhe">${UI.esc(item.quantity)} × ${UI.moeda(item.price)}</span>
                </li>
            `).join('')}
        </ul>
        <p class="comanda__total"><span>Total</span><span>${UI.moeda(total)}</span></p>
    `;
    document.getElementById('total').textContent = UI.moeda(total);

    const pagar = document.getElementById('pagar');
    pagar.disabled = total === 0;
    pagar.addEventListener('click', () => processarPagamento(cart, pagar));
});

// Reaproveita a cobrança do mesmo cliente e carrinho: tentar de novo não pode duplicar o pedido
async function obterPreferencia(cart) {
    const cliente = sessionStorage.getItem('cliente') || localStorage.getItem('cliente');
    const chave = JSON.stringify([cliente, cart]);
    const salva = JSON.parse(sessionStorage.getItem('preferencia'));
    if (salva?.chave === chave) return salva.id;

    const response = await fetch('/pagamento/criar-preferencia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cart, cliente }),
    });
    const data = await response.json();
    if (!response.ok || !data.id) {
        const erro = new Error(data.error || 'Preferência de pagamento não criada');
        // 409: o cliente precisa saber o que mudou no pedido
        if (response.status === 409) erro.paraCliente = data.error;
        throw erro;
    }
    sessionStorage.setItem('preferencia', JSON.stringify({ chave, id: data.id }));
    return data.id;
}

async function processarPagamento(cart, botao) {
    UI.ocupado(botao, true);

    try {
        const preferencia = await obterPreferencia(cart);

        // Configuração do Mercado Pago com a chave pública
        const mp = new MercadoPago('TEST-a8f02ffe-cfad-4293-ae54-18adfc1c0159');

        // Realiza o checkout com a preferência criada
        mp.checkout({
            preference: { id: preferencia },
            autoOpen: true,
        });
    } catch (error) {
        console.error('Erro ao processar pagamento:', error);
        UI.avisar(error.paraCliente || 'Não foi possível abrir o pagamento. Tente de novo ou chame um atendente.', 'erro');
    }

    UI.ocupado(botao, false);
}

function mostrarPopupAvaliacao() {
    const popup = document.getElementById('avaliacao-popup');
    const estrelas = document.getElementById('stars-container');

    estrelas.querySelectorAll('label').forEach((label) => label.remove());
    for (let i = 1; i <= 5; i++) {
        estrelas.insertAdjacentHTML('beforeend',
            `<label><input class="visualmente-oculto" type="radio" name="nota" value="${i}" required aria-label="${i} de 5">★</label>`);
    }

    document.getElementById('avaliacao-form').onsubmit = (e) => {
        e.preventDefault();
        popup.close();
        UI.avisar('Obrigado pela sua avaliação!');
        // Aqui você poderia enviar os dados ao backend
    };

    popup.showModal();
}
