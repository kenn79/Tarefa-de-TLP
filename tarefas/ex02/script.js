const meses = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
];

const CHAVE_TAREFAS = "minhas-tarefas";

// Persistência
/**
 * Lê as tarefas do localStorage e valida o formato dos dados.
 * Devolve uma lista vazia quando ainda não existe armazenamento.
 * @returns {Array<{titulo: string, estado: string}>}
 * @throws {Error} Quando o JSON ou o formato guardado é inválido.
 */
function carregarTarefas() {
    const tarefasSalvas = localStorage.getItem(CHAVE_TAREFAS);
    if (tarefasSalvas === null) {
        return [];
    }

    const dados = JSON.parse(tarefasSalvas);
    const estadosValidos = ["por-fazer", "concluida"];
    const dadosValidos = Array.isArray(dados) && dados.every(tarefa =>
        tarefa &&
        typeof tarefa.titulo === "string" &&
        estadosValidos.includes(tarefa.estado)
    );

    if (!dadosValidos) {
        throw new Error("Os dados guardados das tarefas têm um formato inválido.");
    }

    return dados;
}

/**
 * Guarda a lista atual de tarefas como JSON no localStorage.
 * @returns {void}
 */
function guardarTarefas() {
    localStorage.setItem(CHAVE_TAREFAS, JSON.stringify(tarefas));
}

const tarefas = carregarTarefas();
let filtroAtivo = "todas";
// Guarda a tarefa até o utilizador confirmar ou cancelar a remoção.
let tarefaAguardandoApagamento = null;

const mensagensListaVazia = {
    todas: ["Nenhuma tarefa ainda", "Adiciona uma no campo abaixo"],
    "por-fazer": ["Nada por fazer. Tudo em dia!"],
    concluida: ["Ainda não concluíste nenhuma tarefa"]
};

// Elementos da página e sons
const elementoDataHoje = document.getElementById("data-hoje");
const listaTarefas = document.querySelector(".lista-tarefas");
const formularioTarefa = document.getElementById("formulario-tarefa");
const campoNovaTarefa = document.getElementById("nova-tarefa");
const modalConfirmacao = document.getElementById("modal-confirmacao");
const mensagemConfirmacao = document.getElementById("mensagem-confirmacao");
const botaoCancelarApagamento = document.getElementById("cancelar-apagamento");
const botaoConfirmarApagamento = document.getElementById("confirmar-apagamento");
const sons = {
    concluir: new Audio("assets/som-concluir-tarefa.mp3"),
    criarEditar: new Audio("assets/som-criar-editar-tarefa.mp3"),
    apagar: new Audio("assets/som-eliminar-tarefa.mp3")
};

Object.values(sons).forEach(som => {
    som.preload = "auto";
});

function reproduzirSom(som) {
    // Reiniciar permite tocar o mesmo áudio novamente sem esperar que termine.
    som.currentTime = 0;
    som.play().catch(erro => {
        console.error(`Não foi possível reproduzir ${som.src}.`, erro);
    });
}

// Renderização
/**
 * Atualiza a lista visível ou mostra o estado vazio do filtro ativo.
 * @param {Array<{titulo: string, estado: string}>} tarefasFiltradas
 * @returns {void}
 */
function mostrarTarefas(tarefasFiltradas) {
    listaTarefas.replaceChildren();
    listaTarefas.classList.toggle("lista-vazia", tarefasFiltradas.length === 0);

    if (tarefasFiltradas.length === 0) {
        const estadoVazio = document.createElement("div");
        estadoVazio.classList.add("estado-vazio");

        const imagemVazia = document.createElement("img");
        imagemVazia.src = "assets/vazio.svg";
        imagemVazia.classList.add("imagem-lista-vazia");

        const mensagens = document.createElement("div");
        mensagens.classList.add("mensagens-lista-vazia");

        // A primeira mensagem é o título; as restantes aparecem como texto normal.
        mensagensListaVazia[filtroAtivo].forEach((mensagem, indice) => {
            const texto = document.createElement(indice === 0 ? "h2" : "p");
            texto.textContent = mensagem;
            mensagens.appendChild(texto);
        });

        estadoVazio.append(imagemVazia, mensagens);
        listaTarefas.appendChild(estadoVazio);
        return;
    }

    tarefasFiltradas.forEach(tarefa => {
        listaTarefas.appendChild(criarCartaoTarefa(tarefa));
    });
}

/**
 * Cria o cartão de uma tarefa e liga os controlos de estado e ações.
 * @param {{titulo: string, estado: string}} tarefa
 * @returns {HTMLElement}
 */
function criarCartaoTarefa(tarefa) {
    const cartao = document.createElement("article");
    cartao.classList.add("tarefa");

    const caixaSelecao = document.createElement("input");
    caixaSelecao.type = "checkbox";
    caixaSelecao.checked = tarefa.estado === "concluida";
    caixaSelecao.addEventListener("change", () => {
        tarefa.estado = caixaSelecao.checked ? "concluida" : "por-fazer";
        guardarTarefas();

        if (caixaSelecao.checked) {
            reproduzirSom(sons.concluir);
        }

        mostrarTarefas(obterTarefasFiltradas());
    });

    const titulo = document.createElement("h3");
    titulo.textContent = tarefa.titulo;

    const acoes = document.createElement("div");
    acoes.classList.add("acoes-tarefa");
    const botaoApagar = criarBotaoAcao("assets/icon-apagar.svg", () => pedirConfirmacaoApagar(tarefa));
    botaoApagar.classList.add("botao-apagar");
    acoes.append(
        botaoApagar,
        criarBotaoAcao("assets/icon-editar.svg", () => editarTituloTarefa(tarefa, titulo))
    );

    cartao.append(caixaSelecao, titulo, acoes);
    return cartao;
}

/**
 * @param {string} caminhoIcone Caminho do ícone exibido.
 * @param {() => void} aoClicar Função executada ao clicar.
 * @returns {HTMLButtonElement}
 */
function criarBotaoAcao(caminhoIcone, aoClicar) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.classList.add("botao-acao");
    const icone = document.createElement("img");
    icone.src = caminhoIcone;
    botao.appendChild(icone);
    // Evita que o campo de edição perca o foco antes de a ação ser executada.
    botao.addEventListener("mousedown", event => event.preventDefault());
    botao.addEventListener("click", aoClicar);
    return botao;
}

/**
 * Abre a confirmação personalizada antes de apagar uma tarefa.
 * @param {{titulo: string, estado: string}} tarefa
 * @returns {void}
 */
function pedirConfirmacaoApagar(tarefa) {
    tarefaAguardandoApagamento = tarefa;
    mensagemConfirmacao.textContent = `Apagar a tarefa "${tarefa.titulo}"?`;
    modalConfirmacao.hidden = false;
    botaoCancelarApagamento.focus();
}

/**
 * Fecha a confirmação personalizada sem apagar a tarefa.
 * @returns {void}
 */
function fecharConfirmacaoApagamento() {
    tarefaAguardandoApagamento = null;
    modalConfirmacao.hidden = true;
}

/**
 * Apaga a tarefa confirmada, guarda e atualiza a lista.
 * @returns {void}
 */
function confirmarApagamento() {
    if (tarefaAguardandoApagamento === null) {
        return;
    }

    const indiceTarefa = tarefas.indexOf(tarefaAguardandoApagamento);
    if (indiceTarefa === -1) {
        fecharConfirmacaoApagamento();
        return;
    }

    fecharConfirmacaoApagamento();
    tarefas.splice(indiceTarefa, 1);
    guardarTarefas();
    reproduzirSom(sons.apagar);
    mostrarTarefas(obterTarefasFiltradas());
}

// Edição inline
/**
 * Substitui o título por um campo editável e configura guardar/cancelar.
 * Enter ou sair do campo guarda; Escape cancela.
 * @param {{titulo: string, estado: string}} tarefa
 * @param {HTMLElement} tituloAtual Elemento de título substituído pelo campo.
 * @returns {void}
 */
function editarTituloTarefa(tarefa, tituloAtual) {
    const campoEdicao = document.createElement("input");
    campoEdicao.type = "text";
    campoEdicao.classList.add("campo-edicao-tarefa");
    campoEdicao.value = tarefa.titulo;
    tituloAtual.replaceWith(campoEdicao);
    campoEdicao.focus();
    campoEdicao.select();

    // O Enter também provoca blur; esta guarda impede guardar duas vezes.
    let edicaoFinalizada = false;

    /**
     * Cancela a edição e volta a desenhar a tarefa sem alterar os dados.
     * @returns {void}
     */
    function cancelarEdicao() {
        if (edicaoFinalizada) {
            return;
        }

        edicaoFinalizada = true;
        mostrarTarefas(obterTarefasFiltradas());
    }

    /**
     * Valida e guarda o novo título, depois atualiza a lista e reproduz o som.
     * @returns {void}
     */
    function salvarEdicao() {
        if (edicaoFinalizada) {
            return;
        }

        const novoTitulo = campoEdicao.value.trim();
        if (!novoTitulo) {
            // A validade é reposta para permitir novas tentativas de edição.
            campoEdicao.setCustomValidity("O título da tarefa não pode ficar vazio.");
            campoEdicao.reportValidity();
            campoEdicao.setCustomValidity("");
            campoEdicao.focus();
            return;
        }

        edicaoFinalizada = true;
        tarefa.titulo = novoTitulo;
        guardarTarefas();
        reproduzirSom(sons.criarEditar);
        mostrarTarefas(obterTarefasFiltradas());
    }

    campoEdicao.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            salvarEdicao();
        } else if (event.key === "Escape") {
            cancelarEdicao();
        }
    });

    campoEdicao.addEventListener("blur", () => {
        if (campoEdicao.value.trim()) {
            salvarEdicao();
        } else {
            cancelarEdicao();
        }
    });
}

/**
 * Devolve todas as tarefas ou apenas as que correspondem ao filtro ativo.
 * @returns {Array<{titulo: string, estado: string}>}
 */
function obterTarefasFiltradas() {
    return filtroAtivo === "todas"
        ? tarefas
        : tarefas.filter(tarefa => tarefa.estado === filtroAtivo);
}

/**
 * Atualiza o filtro ativo e a lista.
 * @param {HTMLButtonElement} botaoSelecionado Botão que representa o filtro.
 * @param {string} estadoFiltro Estado selecionado ou "todas".
 * @returns {void}
 */
function selecionarFiltro(botaoSelecionado, estadoFiltro) {
    document.querySelectorAll(".botao-filtro").forEach(botao => {
        botao.classList.toggle("ativo", botao === botaoSelecionado);
    });

    filtroAtivo = estadoFiltro;
    mostrarTarefas(obterTarefasFiltradas());
}

// Criação e inicialização
/**
 * Trata o envio do formulário e adiciona uma tarefa com título válido.
 * @param {SubmitEvent} event Evento de envio do formulário.
 * @returns {void}
 */
function adicionarTarefa(event) {
    event.preventDefault();

    const titulo = campoNovaTarefa.value.trim();
    if (!titulo) {
        campoNovaTarefa.setCustomValidity("Escreve o título da tarefa.");
        campoNovaTarefa.reportValidity();
        campoNovaTarefa.setCustomValidity("");
        return;
    }

    tarefas.push({ titulo, estado: "por-fazer" });
    guardarTarefas();
    reproduzirSom(sons.criarEditar);
    mostrarTarefas(obterTarefasFiltradas());
    campoNovaTarefa.value = "";
}

/**
 * Define a data, liga os eventos da interface e apresenta a lista inicial.
 * @returns {void}
 */
function iniciarAplicacao() {
    const hoje = new Date();
    elementoDataHoje.textContent = `${meses[hoje.getMonth()]} ${hoje.getDate()}, ${hoje.getFullYear()}`;

    formularioTarefa.addEventListener("submit", adicionarTarefa);
    document.querySelectorAll(".botao-filtro").forEach(botao => {
        botao.addEventListener("click", () => {
            selecionarFiltro(botao, botao.dataset.filtro);
        });
    });
    botaoCancelarApagamento.addEventListener("click", fecharConfirmacaoApagamento);
    botaoConfirmarApagamento.addEventListener("click", confirmarApagamento);
    modalConfirmacao.addEventListener("click", event => {
        if (event.target === modalConfirmacao) {
            fecharConfirmacaoApagamento();
        }
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modalConfirmacao.hidden) {
            fecharConfirmacaoApagamento();
        }
    });

    mostrarTarefas(obterTarefasFiltradas());
}

iniciarAplicacao();

