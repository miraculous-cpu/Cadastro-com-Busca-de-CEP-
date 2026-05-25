/**
 * Classe responsável pela comunicação com a API do ViaCEP.
 */
class ViaCepService {
    /**
     * Busca os dados de endereço a partir de um CEP.
     * @param {string} cep 
     * @returns {Promise<Object>} Dados do endereço ou erro
     */
    async buscarCep(cep) {
        // Remove traços ou espaços que o usuário possa ter digitado
        const cepLimpo = cep.replace(/\D/g, '');

        if (cepLimpo.length !== 8) {
            throw new Error('Formato de CEP inválido. O CEP deve conter 8 dígitos.');
        }

        const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
        
        if (!resposta.ok) {
            throw new Error('Erro ao conectar ao serviço de busca de CEP.');
        }

        const dados = await resposta.json();

        if (dados.erro) {
            throw new Error('CEP não encontrado na base de dados.');
        }

        return dados;
    }
}

/**
 * Classe responsável por gerenciar a interface do formulário e o Web Storage.
 */
class CadastroApp {
    constructor(viaCepServiceInstancia) {
        this.cepService = viaCepServiceInstancia;
        this.STORAGE_KEY = 'dados_cadastro_usuario';

        // Seleção de elementos (Zero divs)
        this.formulario = document.getElementById('formCadastro');
        this.outputStatus = document.getElementById('mensagemStatus');
        
        // Elementos de entrada do formulário
        this.inputs = this.formulario.querySelectorAll('input');

        this.inicializar();
    }

    inicializar() {
        this.restaurarDadosSalvos();
        this.registrarEventos();
    }

    registrarEventos() {
        // Escuta quando o usuário digita no campo de CEP
        const inputCep = document.getElementById('cep');
        inputCep.addEventListener('blur', () => this.processarBuscaCep(inputCep.value));

        // Salva os dados no LocalStorage em tempo real à medida que o usuário digita
        this.formulario.addEventListener('input', () => this.salvarEstadoAtual());

        // Evento de envio do formulário
        this.formulario.addEventListener('submit', (evento) => {
            evento.preventDefault();
            this.finalizarCadastro();
        });
    }

    /**
     * Aciona o serviço Fetch para buscar o CEP e preenche os campos automaticamente.
     */
    async processarBuscaCep(cep) {
        if (!cep) return;

        this.exibirStatus("Buscando endereço...", "info");

        try {
            const endereco = await this.cepService.buscarCep(cep);
            
            // Preenchimento automático mapeando as respostas da API para os IDs do HTML
            document.getElementById('logradouro').value = endereco.logradouro;
            document.getElementById('bairro').value = endereco.bairro;
            document.getElementById('cidade').value = endereco.localidade;
            document.getElementById('estado').value = endereco.uf;

            this.exibirStatus("Endereço preenchido!", "sucesso");
            this.salvarEstadoAtual(); // Salva o endereço preenchido no Storage

        } catch (erro) {
            this.exibirStatus(erro.message, "erro");
        }
    }

    /**
     * Salva o estado de todos os inputs no LocalStorage (Web Storage API).
     */
    salvarEstadoAtual() {
        const dadosFormulario = {};
        
        this.inputs.forEach(input => {
            dadosFormulario[input.name] = input.value;
        });

        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(dadosFormulario));
    }

    /**
     * Restaura os dados salvos previamente caso o usuário recarregue a página (F5).
     */
    restaurarDadosSalvos() {
        const dadosSalvos = localStorage.getItem(this.STORAGE_KEY);

        if (dadosSalvos) {
            const dadosObjeto = JSON.parse(dadosSalvos);
            
            this.inputs.forEach(input => {
                if (dadosObjeto[input.name]) {
                    input.value = dadosObjeto[input.name];
                }
            });
            this.exibirStatus("Rascunho do formulário restaurado.", "info");
        }
    }

    finalizarCadastro() {
        this.exibirStatus("🎉 Cadastro realizado com sucesso! Dados consolidados.", "sucesso");
        // Limpa o armazenamento local após o envio concluído, se desejado
        localStorage.removeItem(this.STORAGE_KEY);
        this.formulario.reset();
    }

    exibirStatus(mensagem, tipo) {
        this.outputStatus.className = tipo;
        this.outputStatus.textContent = mensagem;
    }
}

// Inicialização segura da aplicação
document.addEventListener('DOMContentLoaded', () => {
    const viaCepService = new ViaCepService();
    new CadastroApp(viaCepService);
});