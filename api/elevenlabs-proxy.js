// api/elevenlabs-proxy.js
// Vercel Serverless Function para ElevenLabs TTS
// Versão 2.0 - CORS Completo + Melhor tratamento de erros

const fetch = require('node-fetch');

module.exports = async function handler(request, response) {
  // =========================================
  // 🛡️ CORS HEADERS (ESSENCIAL)
  // =========================================
  response.setHeader('Access-Control-Allow-Credentials', 'true');
  response.setHeader('Access-Control-Allow-Origin', '*'); // Permite todas as origens
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  // Trata requisição PREFLIGHT (OPTIONS)
  if (request.method === 'OPTIONS') {
    response.status(200).end();
    return;
  }

  // =========================================
  // 🔒 VALIDAÇÕES
  // =========================================
  
  // Só aceita POST
  if (request.method !== 'POST') {
    return response.status(405).json({ 
      error: 'Method Not Allowed',
      message: 'Este endpoint só aceita requisições POST'
    });
  }

  // Valida se a chave existe
  const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
  if (!ELEVENLABS_API_KEY) {
    console.error('❌ ELEVENLABS_API_KEY não configurada!');
    return response.status(500).json({ 
      error: 'Chave ElevenLabs não configurada no servidor.',
      message: 'Configure ELEVENLABS_API_KEY nas Environment Variables da Vercel'
    });
  }

  try {
    // =========================================
    // 📥 PROCESSA REQUISIÇÃO
    // =========================================
    const { text, model_id, voice_settings, voice_id } = request.body;

    // Valida texto
    if (!text || text.trim().length === 0) {
      return response.status(400).json({ 
        error: 'Texto é obrigatório',
        message: 'O campo "text" não pode estar vazio'
      });
    }

    // Define padrões
    const VOICE_ID = voice_id || 'ZPsRjgkcEZrCBONpMnfV'; // Voice padrão
    const MODEL_ID = model_id || 'eleven_multilingual_v2';
    const VOICE_SETTINGS = voice_settings || {
      stability: 0.5,
      similarity_boost: 0.7,
    };

    console.log('🎤 Gerando áudio com ElevenLabs...');
    console.log(`📝 Texto: ${text.substring(0, 50)}...`);
    console.log(`🔊 Voice ID: ${VOICE_ID}`);

    // =========================================
    // 🌐 CHAMADA PARA ELEVENLABS
    // =========================================
    const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`;

    const elevenResponse = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': ELEVENLABS_API_KEY,
        'Accept': 'audio/mpeg',
      },
      body: JSON.stringify({
        text: text,
        model_id: MODEL_ID,
        voice_settings: VOICE_SETTINGS,
      }),
    });

    // Verifica resposta
    if (!elevenResponse.ok) {
      const errorText = await elevenResponse.text();
      console.error(`❌ Erro ElevenLabs (${elevenResponse.status}):`, errorText);
      
      return response.status(elevenResponse.status).json({ 
        error: 'Erro na API ElevenLabs',
        status: elevenResponse.status,
        details: errorText,
        message: 'Falha ao gerar áudio. Verifique sua chave API e limites.'
      });
    }

    // =========================================
    // ✅ RETORNA ÁUDIO
    // =========================================
    const audioBlob = await elevenResponse.blob();
    const audioBuffer = await audioBlob.arrayBuffer();
    
    console.log('✅ Áudio gerado com sucesso!');
    
    response.setHeader('Content-Type', 'audio/mpeg');
    response.setHeader('Content-Length', audioBuffer.byteLength);
    return response.status(200).send(Buffer.from(audioBuffer));

  } catch (error) {
    console.error('💥 Erro interno do proxy:', error);
    return response.status(500).json({ 
      error: 'Erro interno do proxy',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}