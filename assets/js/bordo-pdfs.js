(function () {
    'use strict';

    const modal = $('#modalPdfsBordo');
    const mensagem = document.getElementById('mensagemPdfsBordo');
    const engrenagem = document.getElementById('progressoPdfsBordo');
    const sim = document.getElementById('simPdfsBordo');
    const nao = document.getElementById('naoPdfsBordo');
    const fechar = document.getElementById('fecharPdfsBordo');
    const escolhaCarimbo = document.getElementById('escolhaCarimboPdfsBordo');
    const opcaoCarimbo = document.getElementById('opcaoCarimboPdfsBordo');
    const continuar = document.getElementById('continuarPdfsBordo');
    let registros = [];

    function estado(texto, trabalhando, confirmar) {
        mensagem.textContent = texto;
        engrenagem.style.display = trabalhando ? '' : 'none';
        sim.style.display = confirmar ? '' : 'none';
        nao.style.display = confirmar ? '' : 'none';
        fechar.style.display = !trabalhando && !confirmar ? '' : 'none';
        escolhaCarimbo.style.display = 'none';
        continuar.style.display = 'none';
    }

    document.getElementById('gerarTodosPdfs').addEventListener('click', function () {
        const tabela = $('#dynamic-table').DataTable();
        registros = tabela.rows({ search: 'applied', order: 'applied' }).nodes().toArray().map(function (linha) {
            const link = linha.querySelector('a[title="Imprimir"]');
            return link && { url: link.href, data: linha.cells[1].textContent.trim(), nome: linha.querySelector('.bordo-beneficiario').textContent.trim() };
        }).filter(Boolean);
        if (!registros.length) estado('Não há diários na lista para gerar PDFs.', false, false);
        else if (!window.showDirectoryPicker) estado('A seleção de pasta requer Chrome ou Edge em uma conexão segura (HTTPS ou localhost).', false, false);
        else estado('Deseja gerar os PDFs dos ' + registros.length + ' diários da lista?', false, true);
        modal.modal('show');
    });

    function nomeSeguro(valor) {
        return valor.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').replace(/[. ]+$/g, '').trim();
    }

    async function arquivoDisponivel(pasta, base) {
        for (let numero = 1; ; numero++) {
            const nome = base + (numero === 1 ? '' : ' (' + numero + ')') + '.pdf';
            try {
                await pasta.getFileHandle(nome);
            } catch (erro) {
                if (erro.name === 'NotFoundError') return pasta.getFileHandle(nome, { create: true });
                throw erro;
            }
        }
    }

    function carregarRelatorio(url) {
        return new Promise(function (resolve, reject) {
            const quadro = document.createElement('iframe');
            quadro.style.cssText = 'position:fixed;left:-10000px;top:0;width:1024px;height:768px;border:0';
            quadro.onload = function () {
                try {
                    const doc = quadro.contentDocument;
                    const conteudo = doc.querySelector('.print-container');
                    if (!conteudo) throw new Error('Não foi possível carregar o relatório. Verifique sua sessão.');
                    const script = doc.createElement('script');
                    script.src = '/vendor/html2pdf/html2pdf.bundle.min.js';
                    script.onload = function () { resolve({ quadro: quadro, conteudo: conteudo }); };
                    script.onerror = function () { quadro.remove(); reject(new Error('Não foi possível carregar o gerador de PDFs.')); };
                    doc.head.appendChild(script);
                } catch (erro) { quadro.remove(); reject(erro); }
            };
            quadro.onerror = function () { quadro.remove(); reject(new Error('Não foi possível carregar o relatório.')); };
            quadro.src = url;
            document.body.appendChild(quadro);
        });
    }

    sim.addEventListener('click', function () {
        estado('Escolha se deseja incluir o carimbo nos PDFs.', false, false);
        opcaoCarimbo.value = 'com';
        escolhaCarimbo.style.display = '';
        continuar.style.display = '';
    });

    async function gerarPdfs(incluirCarimbo) {
        let pasta;
        try {
            pasta = await window.showDirectoryPicker({ mode: 'readwrite' });
        } catch (erro) {
            if (erro.name !== 'AbortError') estado('Não foi possível selecionar a pasta: ' + erro.message, false, false);
            return;
        }
        let concluidos = 0;
        const falhas = [];
        let semCarimboCadastrado = 0;
        estado('Gerando PDFs: 0 de ' + registros.length + '.', true, false);
        for (const registro of registros) {
            let relatorio;
            let carimboAusente = false;
            try {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(registro.data)) throw new Error('Data da atividade inválida.');
                relatorio = await carregarRelatorio(registro.url);
                const doc = relatorio.quadro.contentDocument;
                if (incluirCarimbo) {
                    const opcao = doc.getElementById('opcaoCarimbo');
                    const carimbo = doc.getElementById('carimboTerapeuta');
                    if (!opcao || !carimbo) throw new Error('Opção de carimbo indisponível no relatório.');
                    opcao.value = 'com';
                    opcao.dispatchEvent(new relatorio.quadro.contentWindow.Event('change'));
                    carimboAusente = !carimbo.querySelector('img');
                }
                await Promise.all(Array.from(doc.images, function (img) {
                    if (img.complete) return Promise.resolve();
                    return new Promise(function (resolve) { img.onload = resolve; img.onerror = resolve; });
                }));
                const pdf = await relatorio.quadro.contentWindow.html2pdf().set({
                    // A biblioteca roda no iframe e reconhece apenas arrays criados nele.
                    margin: relatorio.quadro.contentWindow.Array.of(10, 10, 15, 10),
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                    pagebreak: { mode: ['css', 'legacy'], avoid: ['.tema-block', '.bloco-unico', '.area-assinatura'] }
                }).from(relatorio.conteudo).outputPdf('blob');
                const base = nomeSeguro('Diario Bordo - ' + (registro.nome || 'Beneficiario') + ' - ' + registro.data);
                const arquivo = await arquivoDisponivel(pasta, base);
                const escrita = await arquivo.createWritable();
                try { await escrita.write(pdf); await escrita.close(); }
                catch (erro) { await escrita.abort(); throw erro; }
                concluidos++;
                if (carimboAusente) semCarimboCadastrado++;
            } catch (erro) {
                falhas.push((registro.nome || 'Diário') + ': ' + erro.message);
            } finally {
                if (relatorio) relatorio.quadro.remove();
            }
            estado('Gerando PDFs: ' + (concluidos + falhas.length) + ' de ' + registros.length + '.', true, false);
        }
        estado(concluidos + ' tarefas concluídas.' + (semCarimboCadastrado ? ' ' + semCarimboCadastrado + ' relatório(s) sem carimbo cadastrado.' : '') + (falhas.length ? ' Falhas (' + falhas.length + '): ' + falhas.join('; ') : ''), false, false);
    }
    continuar.addEventListener('click', function () { gerarPdfs(opcaoCarimbo.value === 'com'); });
}());
