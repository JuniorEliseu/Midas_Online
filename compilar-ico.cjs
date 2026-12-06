const fs = require('fs');
const path = require('path');
const pngToIco = require('png-to-ico').default || require('png-to-ico');

const inputPng = path.join(__dirname, 'public', 'logo-quadrado.png');
const outputIco = path.join(__dirname, 'public', 'midas.ico');

pngToIco(inputPng)
    .then(buf => {
        fs.writeFileSync(outputIco, buf);
        console.log('midas.ico profissional multi-resolução gerado com sucesso! Tamanho:', buf.length, 'bytes');
    })
    .catch(err => {
        console.error('Erro ao gerar ico:', err);
        process.exit(1);
    });
