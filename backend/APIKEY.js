const validateApiKey = (req, res, next) => {
    const apiKey = req.headers[`x-api-key`]; 
    const validApiKey = process.env.API_KEY ; 
    if (!apiKey) {
        return res.status(401).json({ error: 'donde esta la apikey' ,mensaje: 'aqui no esta la api key'});
    }
    if (apiKey !== validApiKey) {
        return res.status(401).json({ error: 'apikey no es ' ,mensaje: 'Recuerda usar la cabecera "x-api-key" para enviar la API Key.'});
    }
next();
    
}

module.exports = validateApiKey;