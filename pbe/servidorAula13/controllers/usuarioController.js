const usuarioModel = require("../models/usuarioModel");

const cadastrar = async (req, res) => {
    try {
        const usuario = await usuarioModel.cadastrar(req.body);

       res.status(201).json(usuario);
    }catch (err) {
        res.status(500).json({ error: err.message });
    }
};

const login = async (req, res) => {
    try {
        const usuario = await usuarioModel.login(req.body);

        // if(usuario.length() == 0) {
        //     res.json({"info": "E-mail ou Senha Incorretos"}).status(404).end();
        // }else {
        //     res.json(usuario[0]).status(200).end();
        // }

        (usuario.length === 0) 
        ? res.status(404).json({"info": "E-mail ou Senha Incorretos"})
        : res.status(200).json(usuario[0])
    }catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = {
    cadastrar,
    login
};