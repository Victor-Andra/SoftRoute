//Exports
const mongoose = require("mongoose")
const { getModel } = require('../functions/fncGeral');
//As classe tem que ser declaradas antes das tabelas
//Classe  Plano de Bordoamento 
const bordoClass = require("../models/bordo")


//Classes Extrangeiras
const anoClass = require("../models/ano")
const atendClass = require("../models/atend")
const beneClass = require("../models/bene")
const convClass = require("../models/conv")
const escolaClass = require("../models/escola")
const usuarioClass = require("../models/usuario")
const terapiaClass = require("../models/terapia")

//Tabela Plano de Bordoamento 
var Bordo = getModel("SoftRoute", 'tb_bordo', bordoClass.BordoSchema)

//Tabelas Extrangeiras
var Ano = getModel("PortalDoUsuario", 'tb_ano', anoClass.AnoSchema)
var Atend = getModel("SoftRoute", 'tb_atend', atendClass.AtendSchema)
var Bene = getModel("SoftRoute", 'tb_bene', beneClass.BeneSchema)
var Conv = getModel("SoftRoute", 'tb_conv', convClass.ConvSchema)
var Escola = getModel("SoftRoute", 'tb_escola', escolaClass.EscolaSchema)
var Usuario = getModel("PortalDoUsuario", 'tb_usuario', usuarioClass.UsuarioSchema)
var Terapia = getModel("SoftRoute", 'tb_terapia', terapiaClass.TerapiaSchema)

//Funções auxiliares
const fncGeral = require("./fncGeral")
const Resposta = fncGeral.Resposta;
const ObjectId = require('mongodb').ObjectId;

class BordoMapa{
    constructor(
        dt,
        especialidade,
        profissional,
        escola
        ){
        this.dt = dt,
        this.especialidade = especialidade,
        this.profissional = profissional,
        this.escola = escola
    }
}

module.exports = {
    listaBordo(req, res, resposta){
        let db = req.cookies['preferredDb'];
        Ano = getModel(db, 'tb_ano', anoClass.AnoSchema)
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)
        Terapia = getModel(db, 'tb_terapia', terapiaClass.TerapiaSchema)

        let usuarioAtual = req.cookies['idUsu'];
        let perfilAtual = req.cookies['lvlUsu'];
        let flash = new Resposta();
        let resultado;
        let bordo = [];
        console.log('listando Diários de Bordo')
        Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ }}).then((bene) => {
            bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
            Ano.find().sort({ ano_nome: 1 }).then((ano) =>{
                Escola.find().then((escola) =>{
                    escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena a escola por nome
                    Usuario.findOne({"_id":usuarioAtual}).then((usuario)=>{//Usuário c/ filtro de função = Terapeutas
                        Usuario.find({"usuario_funcaoid":"6241030bfbcc51f47c720a0b"}).then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas
                            terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
                            console.log("Listagem Realizada Usuário!")
                            if(resposta.sucesso == ""){
                                //console.log(' objeto vazio');
                                flash.texto = "";
                                flash.sucesso = "";
                            } else {
                                //console.log(resposta.sucesso+' objeto com valor'+resposta.texto);
                                flash.texto = resposta.texto;
                                flash.sucesso = resposta.sucesso;
                            }
                            res.render('area/bordo/bordoLis', {escolas: escola, anos: ano, bordos: bordo, terapeutas: terapeuta, benes: bene, usuario, perfilAtual,flash})
        })})})})}).catch((err) =>{
            console.log(err)
            req.flash("error_message", "houve um erro ao listar Diários de Bordo")
            res.redirect('admin/erro')
        })
    },
    filtraBordo(req, res){
        let db = req.cookies['preferredDb'];
        Ano = getModel(db, 'tb_ano', anoClass.AnoSchema)
        Atend = getModel(db, 'tb_atend', anoClass.Atend)
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)
        Terapia = getModel(db, 'tb_terapia', terapiaClass.TerapiaSchema)

        let usuarioAtual = req.cookies['idUsu'];
        let tipoPessoa = req.body.bordoTipoPessoa || "Geral";
        let tipoData = req.body.tipoData;
        let dataIni;
        let dataFim;
        let seg;
        let sex;
        let busca;
        let data;
        let ano;
        let mes;
        let dia;
        let isAgendaTerapeuta = false;
        let carregaFiltro = "true";
        let bordoTerapeuta = req.body.bordoTerapeuta || "";
        let bordoBeneficiario = req.body.bordoBeneficiario;
        let dataFinal = req.body.dataFinal;
        let mesBordo = req.body.mesBordo;
        let anoBordo = req.body.anoBordo;
        let lvlUsu = req.cookies['lvlUsu'];
        let arrayIds = ['62421903a12aa557219a0fd3','6242191fa12aa557219a0fd9','6242190fa12aa557219a0fd6','624218f5a12aa557219a0fd0'];//,'62421857a12aa557219a0fc1','624218f5a12aa557219a0fd0'
        arrayIds.forEach((id)=>{
            if(id == lvlUsu){
                isAgendaTerapeuta = true;
            }
        })

        switch (tipoData){
            case "Ano/Mes":
                //dataIni = new Date();
                let mesIni = parseInt(req.body.mesBordo)+1;//UTCMonth = 0-11//+1 Month = 1-12
                let anoIni = parseInt(req.body.anoBordo);
                let diaBordo = fncGeral.diasNoMes((mesIni),anoIni);

                dataIni = new Date(""+anoIni+"-"+((""+mesIni+"").length == 1 ? "0"+mesIni : mesIni)+"-01");
                if (dataIni.getTimezoneOffset() == 180){
                    dataIni.setHours(dataIni.getHours()+3);
                }

                diaBordo = fncGeral.diasNoMes((mesIni),anoIni);
                dataFim = new Date(""+anoIni+"-"+((""+mesIni+"").length == 1 ? "0"+mesIni : mesIni)+"-"+((""+diaBordo+"").length == 1 ? "0"+diaBordo : diaBordo)+"");
                if (dataFim.getTimezoneOffset() == 180){
                    dataFim.setHours(dataFim.getHours()+3);
                }
                dataFim.setHours(23);
                dataFim.setMinutes(59);
                dataFim.setSeconds(59);
                
                dataIni = fncGeral.getDateToIsostring(dataIni);
                dataFim = fncGeral.getDateToIsostring(dataFim);

                break;
            case "Semana":
                console.log("fdafsnaeo"+req.body.dataFinal)
                data = req.body.dataFinal;
                ano = data.substring(0,4);
                mes = parseInt(data.substring(5,7))-1;
                dia = data.substring(8,10);

                seg = new Date();
                seg.setFullYear(ano);
                seg.setUTCMonth(mes);
                seg.setDate(dia);
                seg.setHours(0, 0, 0, 0);

                sex = new Date();
                sex.setFullYear(ano);
                sex.setUTCMonth(mes);
                sex.setDate(dia);
                sex.setHours(23, 59, 59, 0);

                switch (seg.getUTCDay()){
                    case 0://DOM
                        seg.setUTCDate(seg.getUTCDate() + 1);
                        sex.setUTCDate(sex.getUTCDate() + 5);
                        break;
                    case 1://SEG
                        sex.setUTCDate(sex.getUTCDate() + 4);
                        break;
                    case 2://TER
                        seg.setUTCDate(seg.getUTCDate() - 1);
                        sex.setUTCDate(sex.getUTCDate() + 3);
                        break;
                    case 3://QUA
                        seg.setUTCDate(seg.getUTCDate() - 2);
                        sex.setUTCDate(sex.getUTCDate() + 2);
                        break;
                    case 4://QUI
                        seg.setUTCDate(seg.getUTCDate() - 3);
                        sex.setUTCDate(sex.getUTCDate() + 1);
                        break;
                    case 5://SEX
                        seg.setUTCDate(seg.getUTCDate() - 4);
                        break;
                    case 6://SAB
                        seg.setUTCDate(seg.getUTCDate() - 5);
                        sex.setUTCDate(sex.getUTCDate() - 1);
                        break;
                    default:
                        seg.setUTCDate(seg.getUTCDate() + 1);
                        sex.setUTCDate(sex.getUTCDate() + 5);
                        break;
                }
                dataIni = fncGeral.getDateToIsostring(seg);
                dataFim = fncGeral.getDateToIsostring(sex);
console.log(dataIni)
console.log(dataFim)
                break;
            case "Dia":
                data = req.body.dataFinal;
                ano = data.substring(0,4);
                mes = parseInt(data.substring(5,7))-1;
                dia = data.substring(8,10);

                dataIni = new Date();
                dataIni.setFullYear(ano);
                dataIni.setUTCMonth(mes);
                dataIni.setDate(dia);
                dataIni.setHours(0, 0, 0, 0);

                dataFim = new Date();
                dataFim.setFullYear(ano);
                dataFim.setUTCMonth(mes);
                dataFim.setDate(dia);
                dataFim.setHours(23,59,59,0);

                dataIni = fncGeral.getDateToIsostring(dataIni);
                dataFim = fncGeral.getDateToIsostring(dataFim);

                break;
            default:
                
                break;
        }

        switch (tipoPessoa){
            case "Geral":
                if (isAgendaTerapeuta){
                    busca = { bordo_lixo : "false", bordo_dataativ: { $gte :new Date(dataIni), $lte:  new Date(dataFim), } , bordo_terapeutaid: new ObjectId(usuarioAtual) }
                } else {
                    busca = { bordo_lixo : "false", bordo_dataativ: { $gte :new Date(dataIni), $lte:  new Date(dataFim), } }
                }
                break;
            case "Beneficiario":
                if (isAgendaTerapeuta){
                    busca = { bordo_lixo : "false", bordo_dataativ: { $gte :new Date(dataIni), $lte:  new Date(dataFim), } , bordo_beneid: req.body.bordoBeneficiario , bordo_terapeutaid: new ObjectId(usuarioAtual) }
                } else {
                    busca = { bordo_lixo : "false", bordo_dataativ: { $gte :new Date(dataIni), $lte:  new Date(dataFim), } , bordo_beneid: req.body.bordoBeneficiario };
                }
                break;
            case "Terapeuta":
                if (isAgendaTerapeuta){
                    busca = { bordo_lixo : "false", bordo_dataativ: { $gte :new Date(dataIni), $lte:  new Date(dataFim), } , bordo_terapeutaid: new ObjectId(usuarioAtual) }
                } else {
                    busca = { bordo_lixo : "false", bordo_dataativ: { $gte :new Date(dataIni), $lte:  new Date(dataFim), } , bordo_terapeutaid: req.body.bordoTerapeuta };
                }
                break;
            default:
                break;
        }

        Bordo.find(busca).then((bordo) =>{
            console.log("Listagem Realizada dos Diários de Bordo!")
            bordo.forEach((b)=>{
                b.bordo_data = fncGeral.getDataRevert(fncGeral.getData(b.bordo_datacad))
            })
            bordo.forEach((c)=>{
                c.bordo_ativ = fncGeral.getDataRevert(fncGeral.getData(c.bordo_dataativ))
            })
            Ano.find().sort({ ano_nome: 1 }).then((ano) =>{
                Bene.find().then((bene) =>{
                    bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
                    Escola.find().then((escola) =>{
                        escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena a escola por nome
                        Usuario.find().then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas
                            terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
                            Usuario.find({"usuario_funcaoid":"6241030bfbcc51f47c720a0b"}).then((terapeutasina)=>{//Usuário c/ filtro de função = Terapeutas
                                terapeutasina.sort((a,b) => (a.usuario_nome > b.usuario_nome) ? 1 : ((b.usuario_nome > a.usuario_nome) ? -1 : 0));//Ordena o terapeuta por nome
                                console.log("Listagem Realizada Usuário!")
                                res.render('area/bordo/bordoLis', {
                                    escolas: escola, 
                                    anos: ano, 
                                    bordos: bordo, 
                                    terapeutas: terapeuta, 
                                    terapeutasinas: terapeutasina, 
                                    benes: bene, 
                                    usuarioAtual, 
                                    isAgendaTerapeuta, 
                                    // ✅ Envia como valores diretos (mais simples)
                                    carregaFiltro: carregaFiltro,
                                    bordoTerapeuta: bordoTerapeuta,
                                    bordoBeneficiario: bordoBeneficiario,
                                    dataFinal: dataFinal,
                                    mesBordo: mesBordo,
                                    anoBordo: anoBordo,
                                    // ✅ Adiciona os que estavam faltando
                                    tipoPessoa: tipoPessoa,
                                    tipoData: tipoData,
                                    lvlUsu: lvlUsu    
                                })
        })})})})})}).catch((err) =>{
            console.log(err)
            req.flash("error_message", "houve um erro ao listar Diários de Bordo")
            res.redirect('admin/erro')
        })
    },
    carregaBordo(req,res){
        let db = req.cookies['preferredDb'];
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)

        let usuarioAtual = req.cookies['idUsu'];
        console.log("usuarioAtual:"+usuarioAtual)
        //Usuario.find({"usuario_status":"Ativo", $or: [{"usuario_funcaoid":"6241030bfbcc51f47c720a0b"},{"usuario_perfilid":{$in: ["6578ab5248bfdf9fe1b2c8d8","62421903a12aa557219a0fd3"]}}]}).then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas
        Usuario.find().then((terapeuta)=>{//Usuário Sem filtro de função = Terapeutas
        terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
            Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
                bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
                Escola.find().sort({escola_nome: 1}).then((escola)=>{
                    escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena o bene por nome
                    Bene.aggregate([
                        {
                          $match: {
                            "bene_escolanome": { "$ne": null, "$ne": "" }
                          }
                        },
                        {
                          $group: {
                            _id: "$bene_escolanome",
                            colegio: { $addToSet: "$bene_escolanome" }
                          }
                        },
                        {
                          $project: {
                            _id: 0,
                            colegio: 1
                          }
                        },
                        {
                          $unwind: "$colegio" // Desdobra o array para permitir a ordenação
                        },
                        {
                          $sort: { "colegio": 1 } // Ordena em ordem alfabética ascendente
                        },
                        {
                          $group: {
                            _id: null,
                            colegio: { $push: "$colegio" }
                          }
                        },
                        {
                          $project: {
                            _id: 0,
                            colegio: 1
                          }
                        }
                      ]).exec((err, colegio) => {
                        if (err) {
                          console.error("Erro na consulta Bene.aggregate:", err);
                          return;
                        }
                      
                        //console.log("Resultado da consulta Bene.aggregate:", colegio);
                       
                        res.render("area/bordo/bordoCad", {colegios: colegio, escolas: escola, terapeutas: terapeuta, benes: bene, usuarioAtual})
        })})})}).catch((err) =>{
            console.log(err)
            req.flash("error_message", "houve um erro ao listar os Diários de Bordo")
            res.redirect('admin/erro')
        })

    },
    carregaBordomapa(req,res){
        let db = req.cookies['preferredDb'];
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)

        let seg = new Date();
        let sex = new Date();
        let rel = [];
        seg.setHours(0);
        seg.setMinutes(0);
        seg.setSeconds(0);
        sex.setHours(23);
        sex.setMinutes(59);
        sex.setSeconds(59);
        
        Usuario.find({"usuario_status":"Ativo", $or: [{"usuario_funcaoid":"6241030bfbcc51f47c720a0b"},{"usuario_perfilid":{$in: ["6578ab5248bfdf9fe1b2c8d8","62421903a12aa557219a0fd3"]}}]}).then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas
            terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
            Usuario.find({"usuario_funcaoid":"6241030bfbcc51f47c720a0b"}).then((terapeutasina)=>{//Usuário c/ filtro de função = Terapeutas
                terapeutasina.sort((a,b) => (a.usuario_nome > b.usuario_nome) ? 1 : ((b.usuario_nome > a.usuario_nome) ? -1 : 0));//Ordena o terapeuta por nome
                console.log("terapeutasina: "+terapeutasina.length)
                console.log("Listagem Realizada de Usuário")
                Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
                    bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
                    console.log("Listagem Realizada de beneficiarios")
                    Escola.find().then((escola) =>{
                        escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena o bene por nome        
                        res.render("area/bordo/bordoMapa", {escolas: escola, terapeutas: terapeuta, terapeutasinas: terapeutasina, benes: bene})
        })})})}).catch((err) =>{
            console.log(err)
        })
    },
    carregaBordomapaFiltro(req,res){
        let db = req.cookies['preferredDb'];
        Atend = getModel(db, 'tb_atend', atendClass.AtendSchema)
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Conv = getModel(db, 'tb_conv', convClass.ConvSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)
        Terapia = getModel(db, 'tb_terapia', terapiaClass.TerapiaSchema)

        let rel = [];
        let bene_nome;
        let terapiaAtend;
        let terapeutaAtend;
        let periodoDe = fncGeral.getDataInvert(req.body.dataIni);//yyyy-mm-dd -> dd-mm-yyyy
        let periodoAte = fncGeral.getDataInvert(req.body.dataFim);//yyyy-mm-dd -> dd-mm-yyyy
        let rab = new BordoMapa();//objeto para fazer push em BordoMapa
        let seg = fncGeral.getDateFromString(req.body.dataIni, "ini");
        let sex = fncGeral.getDateFromString(req.body.dataFim, "fim");
        seg.setHours(0);
        seg.setMinutes(0);
        seg.setSeconds(0);
        sex.setHours(23);
        sex.setMinutes(59);
        sex.setSeconds(59);
        //let filtroBordoMapa= {bordo_beneid: req.body.bordoBeneid, bordo_datacad: { $gte: seg, $lte: sex}}

        let atendConv = req.body.atendConv; // ← adicione logo após os outros 'let'
        let dataFinal = req.body.dataFinal;
        let mesAtend = req.body.mesAtend;
        let anoAtend = req.body.anoAtend;

        switch (tipoData){
            case "Ano/Mes":
                dataIni = new Date();
                let mesIni = parseInt(req.body.mesAtend);//UTCMonth = 0-11
                let anoIni = parseInt(req.body.anoAtend);
                
                dataIni.setDate(01);
                dataIni.setFullYear(anoIni);
                dataIni.setUTCMonth(mesIni);
                dataIni.setSeconds(00);
                dataIni.setMinutes(00);
                dataIni.setHours(00);
                
                dataFim = new Date();
                dataFim.setFullYear(anoIni);
                dataFim.setUTCMonth(mesIni+1);
                dataFim.setDate(01);
                dataFim.setDate(dataFim.getDate()-1);
                dataFim.setHours(23);
                dataFim.setMinutes(59);
                dataFim.setSeconds(59);

                break;
            case "Semana":
                data = req.body.dataFinal;
                ano = data.substring(0,4);
                mes = parseInt(data.substring(5,7))-1;
                dia = data.substring(8,10);

                seg = new Date();
                seg.setFullYear(ano);
                seg.setUTCMonth(mes);
                seg.setUTCDate(dia);
                seg.setHours(0);
                seg.setMinutes(0);
                seg.setSeconds(0);

                sex = new Date();
                sex.setFullYear(ano);
                sex.setUTCMonth(mes);
                sex.setUTCDate(dia);
                sex.setHours(23);
                sex.setMinutes(59);
                sex.setSeconds(59);

                switch (seg.getUTCDay()){
                    case 0://DOM
                        seg.setUTCDate(seg.getUTCDate() + 1);
                        sex.setUTCDate(sex.getUTCDate() + 5);
                        break;
                    case 1://SEG
                        sex.setUTCDate(sex.getUTCDate() + 4);
                        break;
                    case 2://TER
                        seg.setUTCDate(seg.getUTCDate() - 1);
                        sex.setUTCDate(sex.getUTCDate() + 3);
                        break;
                    case 3://QUA
                        seg.setUTCDate(seg.getUTCDate() - 2);
                        sex.setUTCDate(sex.getUTCDate() + 2);
                        break;
                    case 4://QUI
                        seg.setUTCDate(seg.getUTCDate() - 3);
                        sex.setUTCDate(sex.getUTCDate() + 1);
                        break;
                    case 5://SEX
                        seg.setUTCDate(seg.getUTCDate() - 4);
                        break;
                    case 6://SAB
                        seg.setUTCDate(seg.getUTCDate() - 5);
                        sex.setUTCDate(sex.getUTCDate() - 1);
                        break;
                    default:
                        seg.setUTCDate(seg.getUTCDate() + 1);
                        sex.setUTCDate(sex.getUTCDate() + 5);
                        break;
                }
                dataIni = seg;
                dataFim = sex;

                //console.log("req.body.dataFinal:"+req.body.dataFinal)
                //console.log("seg:"+seg);
                //console.log("sex:"+sex);
                
                break;
            case "Dia":
                data = req.body.dataFinal;
                ano = data.substring(0,4);
                mes = parseInt(data.substring(5,7))-1;
                dia = data.substring(8,10);

                dataIni = new Date();
                dataIni.setFullYear(ano);
                dataIni.setUTCMonth(mes);
                dataIni.setUTCDate(dia);
                dataIni.setHours(0);
                dataIni.setMinutes(0);
                dataIni.setSeconds(0);

                dataFim = new Date();
                dataFim.setFullYear(ano);
                dataFim.setUTCMonth(mes);
                dataFim.setUTCDate(dia);
                dataFim.setHours(23);
                dataFim.setMinutes(59);
                dataFim.setSeconds(59);

                break;
            default:
                
                break;
        }

        console.log("dataIni: "+dataIni);
        console.log("dataFim: "+dataFim);
        
        switch (tipoPessoa){
            case "Geral":
                busca = { atend_atenddata: { $gte : new Date(dataIni), $lte:  new Date(dataFim) } }
                break;
            case "Beneficiario":
                busca = { atend_atenddata: { $gte : dataIni, $lte:  dataFim } , atend_beneid: req.body.atendBeneficiario };
                break;
            case "Terapeuta":
                busca = { atend_atenddata: { $gte : new Date(dataIni), $lte:  new Date(dataFim) } ,  $or: [{ atend_terapeutaid: req.body.atendTerapeuta },{ atend_mergeterapeutaid: req.body.atendTerapeuta }] };
                //console.log("req.body.atendTerapeuta:"+req.body.atendTerapeuta);
                break;
            case "Convenio": // ← novo caso — note o acento no valor, pois vem da view como "Convenio" Wagner cintra 25/11/2025
                busca = { atend_atenddata: { $gte : new Date(dataIni), $lte:  new Date(dataFim) }, atend_convid: req.body.atendConv };
                //console.log("req.body.atendConv:"+req.body.atendConv);
                break;
            default:
                busca = { atend_atenddata: { $gte : new Date(dataIni), $lte:  new Date(dataFim) } }
                break;
        }

        Atend.find(busca).then((at)=>{
            Usuario.find({usuario_funcaoid:"6241030bfbcc51f47c720a0b"}).then((terapeuta)=>{
                terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena por ordem alfabética     
                Usuario.find({"usuario_funcaoid":"6241030bfbcc51f47c720a0b"}).then((terapeutasina)=>{//Usuário c/ filtro de função = Terapeutas
                    terapeutasina.sort((a,b) => (a.usuario_nome > b.usuario_nome) ? 1 : ((b.usuario_nome > a.usuario_nome) ? -1 : 0));//Ordena o terapeuta por nome
                    console.log("terapeutasina: "+terapeutasina.length)
                    Terapia.find().then((terapia)=>{
                        terapia.sort((a,b) => (a.terapia_nome > b.terapia_nome) ? 1 : ((b.terapia_nome > a.terapia_nome) ? -1 : 0));//Ordena por ordem alfabética 
                        Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
                            bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
                            bene.some((b)=>{
                                if((""+b._id) === (""+req.body.bordoBeneid)){
                                    bene_nome = b.bene_nome;
                                    return true;
                                }
                                return false;
                            })
                            Conv.findOne({_id: conv_id}).then((conv)=>{
                                conv_nome = conv.conv_nome;
                                at.sort(function(a, b) {
                                    let d1 = new Date(a.atend_atenddata);
                                    let d2 = new Date(b.atend_atenddata);
                                    d1.setHours(0);
                                    d1.setMinutes(0);
                                    d1.setSeconds(0);
                                    d2.setHours(0);
                                    d2.setMinutes(0);
                                    d2.setSeconds(0);
                                    if(d1 == d2){
                                        return true;
                                    } else {
                                        if(d1 < d2){
                                            return -1;
                                        } else {
                                            return true;
                                        }
                                    }
                                });
                                at.forEach((atend)=>{
                                    rab.dt = (fncGeral.getData(atend.atend_atenddata));
                                    categorias = atend.atend_cartegoria
                                    switch (categorias){
                                        case "Apoio":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        case "Extra":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        case "Falta":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        case "Falta Justificada":
                                            terapiaAtend = atend.atend_mergeterapiaid
                                            terapeutaAtend = atend.atend_mergeterapeutaid;;
                                            break;
                                        case "Falta Absoluta":
                                            terapiaAtend = atend.atend_mergeterapiaid
                                            terapeutaAtend = atend.atend_mergeterapeutaid;;
                                            break;
                                        case "Glosa":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        case "Padrão":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        case "Pais":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        case "Substituição":
                                            terapiaAtend = atend.atend_mergeterapiaid;
                                            terapeutaAtend = atend.atend_mergeterapeutaid;
                                            break;
                                        case "Supervisão":
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                        default:
                                            terapiaAtend = atend.atend_terapiaid;
                                            terapeutaAtend = atend.atend_terapeutaid;
                                            break;
                                    }
                                    rab.especialidade = terapiaAtend;
                                    rab.profissional = terapeutaAtend;

                                    rel.push(rab);
                                    rab = new BordoMapa();
                                });
                                res.render("area/bordo/bordoMapa", {benes: bene, terapeutas: terapeuta, terapias: terapia, terapeutasinas: terapeutasina, rels: rel, periodoDe, periodoAte, conv_nome, bene_nome})
                            })
                        })
                    })
                })
            })
        }).catch((err) =>{
            console.log(err)
        })
    },
    bordoSuplis(req, res){
        let db = req.cookies['preferredDb'];
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Bordo = getModel(db, 'tb_bordo', bordoClass.BordoSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)

        Bordo.find().then((bordo) =>{
            Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
            bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
            Escola.find().then((escola) =>{
                escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena a escola por nome
                Usuario.find({"usuario_funcaoid":"6241030bfbcc51f47c720a0b"}).then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas
                    terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
                    res.render('area/bordo/bordoSuplis', {escolas: escola, bordos: bordo, terapeutas: terapeuta, benes: bene})
                })})})}).catch((err) =>{
            console.log(err)
            res.redirect('admin/erro')
        })
    },
    carregaBordoediOLD(req,res){
        let db = req.cookies['preferredDb'];
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Bordo = getModel(db, 'tb_bordo', bordoClass.BordoSchema)
        Conv = getModel(db, 'tb_conv', convClass.ConvSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)
        Terapia = getModel(db, 'tb_terapia', terapiaClass.TerapiaSchema)

        let usuarioAtual = req.cookies['idUsu'];
        Bordo.findById(req.params.id).then((bordo) =>{console.log("ID: "+bordo._id)
            Conv.find().then((conv)=>{
                Terapia.find().then((terapia)=>{
                    console.log("Listagem Realizada de terapias")
                    Usuario.find().then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas, supervisores, diretores, corrdenadores
                        terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
                        console.log("Listagem Realizada de Usuário")
                        Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
                            bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
                            console.log("Listagem Realizada de beneficiarios")
                            Escola.find().then((escola) =>{
                                escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena o bene por nome        
                                Bene.aggregate([
                                    {
                                        $match: {
                                        "bene_escolanome": { "$ne": null, "$ne": "" }
                                        }
                                    },
                                    {
                                        $group: {
                                        _id: "$bene_escolanome",
                                        colegio: { $addToSet: "$bene_escolanome" }
                                        }
                                    },
                                    {
                                        $project: {
                                        _id: 0,
                                        colegio: 1
                                        }
                                    },
                                    {
                                        $unwind: "$colegio" // Desdobra o array para permitir a ordenação
                                    },
                                    {
                                        $sort: { "colegio": 1 } // Ordena em ordem alfabética ascendente
                                    },
                                    {
                                        $group: {
                                        _id: null,
                                        colegio: { $push: "$colegio" }
                                        }
                                    },
                                    {
                                        $project: {
                                        _id: 0,
                                        colegio: 1
                                        }
                                    }
                                    ]).exec((err, colegio) => {
                                        if (err) {
                                            console.error("Erro na consulta Bene.aggregate:", err);
                                            return;
                                        }
                                        
                                        //console.log("Resultado da consulta Bene.aggregate:", colegio);    
                                        res.render("area/bordo/bordoEdi", {colegios: colegio, bordo, convs: conv, escolas: escola, terapias: terapia, terapeutas: terapeuta, benes: bene, usuarioAtual})
        })})})})})})}).catch((err) =>{
            console.log(err)
            req.flash("error_message", "houve um erro ao Realizar as listas!")
            res.render('admin/erro')
        })
    },
    carregaBordoedi(req, res) {
    let db = req.cookies['preferredDb'];
    Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
    Bordo = getModel(db, 'tb_bordo', bordoClass.BordoSchema)
    Conv = getModel(db, 'tb_conv', convClass.ConvSchema)
    Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)
    Terapia = getModel(db, 'tb_terapia', terapiaClass.TerapiaSchema)

    let usuarioAtual = req.cookies['idUsu'];
    
    Bordo.findById(req.params.id).then((bordo) => {
        console.log("ID: " + bordo._id);
        
        // ✅ CORREÇÃO: Formata a data no backend EXATAMENTE como na lista
        if (bordo && bordo.bordo_dataativ) {
            bordo.bordo_dataativ_exibicao = fncGeral.getDataRevert(fncGeral.getData(bordo.bordo_dataativ));
        }

        Conv.find().then((conv) => {
            Terapia.find().then((terapia) => {
                console.log("Listagem Realizada de terapias")
                Usuario.find().then((terapeuta) => {
                    terapeuta.sort((a, b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));
                    console.log("Listagem Realizada de Usuário")
                    Bene.find({ bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
                        bene.sort((a, b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));
                        console.log("Listagem Realizada de beneficiarios")
                        Escola.find().then((escola) => {
                            escola.sort((a, b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));
                            Bene.aggregate([
                                { $match: { "bene_escolanome": { "$ne": null, "$ne": "" } } },
                                { $group: { _id: "$bene_escolanome", colegio: { $addToSet: "$bene_escolanome" } } },
                                { $project: { _id: 0, colegio: 1 } },
                                { $unwind: "$colegio" },
                                { $sort: { "colegio": 1 } },
                                { $group: { _id: null, colegio: { $push: "$colegio" } } },
                                { $project: { _id: 0, colegio: 1 } }
                            ]).exec((err, colegio) => {
                                if (err) {
                                    console.error("Erro na consulta Bene.aggregate:", err);
                                    return;
                                }
                                
                                res.render("area/bordo/bordoEdi", {
                                    colegios: colegio, 
                                    bordo, // Agora o objeto 'bordo' contém 'bordo_dataativ_exibicao' formatado corretamente
                                    convs: conv, 
                                    escolas: escola, 
                                    terapias: terapia, 
                                    terapeutas: terapeuta, 
                                    benes: bene, 
                                    usuarioAtual
                                })
                            })
                        })
                    })
                })
            })
        })
    }).catch((err) => {
        console.log(err)
        req.flash("error_message", "houve um erro ao Realizar as listas!")
        res.render('admin/erro')
    })
},
    cadastraBordo(req,res){
        let resultado;
        let flash = new Resposta();
        
        bordoClass.bordoAdicionar(req,res).then((result)=>{
            console.log("Cadastro Realizado!")
            console.log(result)
            resultado = true;
        }).catch((err)=>{
            resultado = err
            console.log("ERRO:")
        }).finally(()=>{
            if (resultado == true){
                flash.texto = "Diário de Bordo cadastrado com sucesso!"
                flash.sucesso = "true"
                console.log('verdadeiro')
                this.listaBordo(req,res,flash)
            } else {
                flash.texto = resultado
                flash.sucesso = "false"
                console.log('falso')
                res.render('admin/erro', flash);
            }
        })
    },
    atualizaBordo(req,res){
        let resultado;
        let flash = new Resposta();
        try{
            bordoClass.bordoEditar(req,res).then((res)=>{
                console.log("Atualização Realizada!")
                console.log(res)
                resultado = res;
            }).catch((err) =>{
                console.log("error1")
                console.log(err)
                resultado = err;
                res.render('admin/erro')
            }).finally(() =>{
                if(resultado == true){
                    //Volta para a debitsubcateg de listagem
                    console.log("Listagem Realizada!")
                    flash.texto = "Atualizado com Sucesso!"
                    flash.sucesso = "true"
                    this.listaBordo(req,res,flash)
                }else{
                    //passar classe de erro
                    console.log("error")
                    console.log(resultado)
                    flash.texto = resultado
                    flash.sucesso = "false"
                    this.listaBordo(req,res,flash)
                }
            })
        } catch(err1){
            console.log(err1)
            res.render('admin/erro')
        }
    },
    carregaBordoimp(req,res){
        let db = req.cookies['preferredDb'];
        Bene = getModel(db, 'tb_bene', beneClass.BeneSchema)
        Bordo = getModel(db, 'tb_bordo', bordoClass.BordoSchema)
        Conv = getModel(db, 'tb_conv', convClass.ConvSchema)
        Escola = getModel(db, 'tb_escola', escolaClass.EscolaSchema)
        Terapia = getModel(db, 'tb_terapia', terapiaClass.TerapiaSchema)

        let usuarioAtual = req.cookies['idUsu'];
        Bordo.findById(req.params.id).then((bordo) =>{console.log("ID: "+bordo._id)
            Conv.find().then((conv)=>{
                Terapia.find().then((terapia)=>{
                    console.log("Listagem Realizada de terapias")
                    Usuario.find().then((terapeuta)=>{//Usuário c/ filtro de função = Terapeutas, supervisores, diretores, corrdenadores
                        terapeuta.sort((a,b) => ((a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.usuario_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome//Ordena o terapeuta por nome
                        console.log("Listagem Realizada de Usuário")
                        Bene.find({bene_status: "Ativo", bene_nome: { $not: /\./ } }).then((bene) => {
                            bene.sort((a,b) => ((a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? 1 : (((b.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, "")) > (a.bene_nome.normalize('NFD').replace(/[\u0300-\u036f]/g, ""))) ? -1 : 0));//Ordena o bene por nome
                            console.log("Listagem Realizada de beneficiarios")
                            Escola.find().then((escola) =>{
                                escola.sort((a,b) => (a.escola_nome > b.escola_nome) ? 1 : ((b.escola_nome > a.escola_nome) ? -1 : 0));//Ordena o bene por nome        
                                Bene.aggregate([
                                    {
                                        $match: {
                                        "bene_escolanome": { "$ne": null, "$ne": "" }
                                        }
                                    },
                                    {
                                        $group: {
                                        _id: "$bene_escolanome",
                                        colegio: { $addToSet: "$bene_escolanome" }
                                        }
                                    },
                                    {
                                        $project: {
                                        _id: 0,
                                        colegio: 1
                                        }
                                    },
                                    {
                                        $unwind: "$colegio" // Desdobra o array para permitir a ordenação
                                    },
                                    {
                                        $sort: { "colegio": 1 } // Ordena em ordem alfabética ascendente
                                    },
                                    {
                                        $group: {
                                        _id: null,
                                        colegio: { $push: "$colegio" }
                                        }
                                    },
                                    {
                                        $project: {
                                        _id: 0,
                                        colegio: 1
                                        }
                                    }
                                    ]).exec((err, colegio) => {
                                        if (err) {
                                            console.error("Erro na consulta Bene.aggregate:", err);
                                            return;
                                        }
                                        
                                        //console.log("Resultado da consulta Bene.aggregate:", colegio);    
                                        const dataAtividade = bordo.bordo_dataativ ? fncGeral.getDataRevert(fncGeral.getData(bordo.bordo_dataativ)) : "";
                                        const responsavel = terapeuta.find(usu => String(usu._id) === String(bordo.bordo_terapeutaid));
                                        const carimboTerapeuta = responsavel && responsavel.usuario_carimbo ? Buffer.from(responsavel.usuario_carimbo).toString('base64') : "";
                                        res.render("area/bordo/bordoImp", {colegios: colegio, bordo, dataAtividade, carimboTerapeuta, convs: conv, escolas: escola, terapias: terapia, terapeutas: terapeuta, benes: bene, usuarioAtual})
        })})})})})})}).catch((err) =>{
            console.log(err)
            req.flash("error_message", "houve um erro ao Realizar as listas!")
            res.render('admin/erro')
        })
    },
    deletaBordo(req,res){
        let db = req.cookies['preferredDb'];
        Bordo = getModel(db, 'tb_bordo', bordoClass.BordoSchema)

        let usuarioAtual = req.cookies['idUsu'];
        let resposta;
        let flash = new Resposta();
        Bordo.findByIdAndUpdate(req.params.id,{$set: {'bordo_lixo': 'true', 'bordo_usuidedi': usuarioAtual}}).then(() =>{
            resposta = "true";
        }).catch((err) =>{
            resposta = err;
            console.log(err)
            req.flash("error_message", "houve um erro ao listar os Diários de Bordo")
            res.render('admin/erro')
        }).finally(()=>{
            if (resposta == "true"){
                flash.texto = "Diário Bordo deletado!";
                flash.sucesso = "true";
            } else {
                flash.texto = "Erro ao deletar Diário Bordo";
                flash.sucesso = "false";
            }
            this.listaBordo(req,res, resposta)
        })
    }
}
