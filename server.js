require("dotenv").config();
const express=require("express"),QR=require("qrcode"),fs=require("fs"),path=require("path"),crypto=require("crypto");
const app=express();app.use(express.json());app.use(express.static(path.join(__dirname,"public")));
const file=path.join(__dirname,"data.json");
const seed={settings:{restaurant:"iboutelecomemobile — Restaurant démo",phone:"774921807",address:"Ziguinchor",basePrepMinutes:20,minutesPerOrder:5,acceptingOrders:true},menu:[{id:"1",category:"Plats",name:"Poulet braisé",description:"Avec accompagnement au choix",price:3500,available:true},{id:"2",category:"Plats",name:"Burger maison",description:"Steak, fromage et frites",price:3000,available:true},{id:"3",category:"Plats",name:"Poisson grillé",description:"Poisson du jour",price:4500,available:true},{id:"4",category:"Boissons",name:"Jus de bissap",description:"Jus frais local",price:700,available:true},{id:"5",category:"Desserts",name:"Salade de fruits",description:"Fruits de saison",price:1200,available:true}],orders:[]};
function db(){if(!fs.existsSync(file))fs.writeFileSync(file,JSON.stringify(seed,null,2));return JSON.parse(fs.readFileSync(file))}
function save(d){fs.writeFileSync(file,JSON.stringify(d,null,2))}
const base=()=>process.env.BASE_URL||`http://localhost:${process.env.PORT||3000}`;
app.get("/api/public",(q,r)=>{let d=db();r.json({settings:d.settings,menu:d.menu.filter(x=>x.available),queue:d.orders.filter(x=>["reçue","en préparation"].includes(x.status)).length})});
app.get("/api/admin",(q,r)=>r.json(db()));
app.post("/api/settings",(q,r)=>{let d=db();Object.assign(d.settings,q.body);save(d);r.json(d.settings)});
app.post("/api/menu",(q,r)=>{let d=db(),x=q.body;if(!x.name||!Number(x.price))return r.status(400).json({error:"Nom et prix obligatoires"});let p={id:crypto.randomBytes(4).toString("hex"),category:x.category,name:x.name,description:x.description||"",price:Number(x.price),available:true};d.menu.push(p);save(d);r.status(201).json(p)});
app.patch("/api/menu/:id",(q,r)=>{let d=db(),p=d.menu.find(x=>x.id===q.params.id);if(!p)return r.sendStatus(404);Object.assign(p,q.body);save(d);r.json(p)});
app.post("/api/orders",(q,r)=>{let d=db(),{customer,phone,items}=q.body;if(!customer||!items?.length)return r.status(400).json({error:"Commande incomplète"});let lines=items.map(i=>{let p=d.menu.find(x=>x.id===i.id&&x.available);if(!p)throw Error("Article indisponible");return{id:p.id,name:p.name,price:p.price,qty:Math.max(1,Number(i.qty)||1)}});let total=lines.reduce((s,x)=>s+x.price*x.qty,0),active=d.orders.filter(x=>["reçue","en préparation"].includes(x.status)).length,eta=Number(d.settings.basePrepMinutes)+active*Number(d.settings.minutesPerOrder);let o={id:"CMD-"+crypto.randomBytes(3).toString("hex").toUpperCase(),customer,phone,items:lines,total,eta,status:"reçue",createdAt:new Date().toISOString()};d.orders.push(o);save(d);r.status(201).json(o)});
app.patch("/api/orders/:id",(q,r)=>{let d=db(),o=d.orders.find(x=>x.id===q.params.id);if(!o)return r.sendStatus(404);o.status=q.body.status;save(d);r.json(o)});
app.get("/api/qr",async(q,r)=>r.json({url:base()+"/menu",data:await QR.toDataURL(base()+"/menu",{width:600,margin:2})}));
app.get("/menu",(q,r)=>r.sendFile(path.join(__dirname,"public/menu.html")));
app.get("/admin",(q,r)=>r.sendFile(path.join(__dirname,"public/admin.html")));
app.listen(process.env.PORT||3000,()=>console.log("QR Marchands prêt : "+base()));
