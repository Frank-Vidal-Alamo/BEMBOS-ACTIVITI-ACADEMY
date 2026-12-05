export const CATS=[['black','Black Week','Zap'],['epica','Épica Extrema','Flame'],['promos','Promos Exclusivas','BadgePercent'],['combos','Combos','ShoppingBasket'],['hamb','Hamburguesas','Sandwich'],['menus','Menús Bembos','UtensilsCrossed'],['comp','Complementos','GlassWater'],['pollo','Pollo','Drumstick'],['lonch','Loncherita por la Educación','GraduationCap']]
// [id, nombre, descripción, precio, precio anterior, categoría, tag(2|P|C), foto, ingredientes, alérgenos, kcal]
const IMG='/products/'
export const P=[
['b1','Combo Extrema Black','1 Extrema reg + 1 papa reg + 1 gaseosa personal',17.9,37.7,'black','',IMG+'burger-classic.jpg','carne,queso,tocino,pan,papas','gluten,lácteos,soya',980],
['b2','Combo Queso Tocino Black','1 Queso Tocino reg + 1 papa reg + 1 gaseosa personal',14.9,31.7,'black','',IMG+'burger-bacon.jpg','carne,queso,tocino,pan','gluten,lácteos',900],
['b3','Combo A lo pobre Black','1 A lo pobre reg + 1 papa reg + 1 gaseosa personal',13.9,29.7,'black','',IMG+'burger-grill.jpg','carne,huevo,plátano,pan','gluten,huevo',920],
['b4','Combo Churrita Black','1 Churrita reg + 1 papa reg + 1 gaseosa personal',12.9,27.7,'black','',IMG+'burger-combo.jpg','carne,salsa criolla,ají,pan','gluten',860],
['b5','Combo Clásica Black','1 Clásica reg + 1 papa reg + 1 gaseosa personal',11.9,28.7,'black','',IMG+'burger-classic.jpg','carne,lechuga,tomate,pan','gluten',820],
['e1','Épica Extrema','Hamburguesa doble con papas al hilo y queso',24.9,0,'epica','',IMG+'burger-bacon.jpg','doble carne,papas al hilo,queso','gluten,lácteos',1100],
['p1','Dúo Imperdible','1 Clásica reg, 1 Churrita reg, 2 papas reg',19.9,45.6,'promos','2',IMG+'burger-combo.jpg','carne,lechuga,ají','gluten',1500],
['p2','Dúo Sabroso','2 A lo Pobre reg, 2 papas reg, 2 gaseosas personales',28.9,68.4,'promos','2',IMG+'burger-grill.jpg','carne,huevo,plátano','gluten,huevo',1700],
['p3','Dúo Queso Tocino','2 Queso Tocino reg, 2 papas reg',25.9,43.6,'promos','2',IMG+'burger-bacon.jpg','carne,queso,tocino','gluten,lácteos',1600],
['p4','Dúo Finde','1 churrita reg + 1 queso tocino reg + 2 papas reg',19.9,43.6,'promos','2',IMG+'burger-classic.jpg','carne,queso,ají','gluten,lácteos',1500],
['p5','Promo Doble Queso Tocino','1 Doble queso tocino regular, 1 papa regular, gaseosa personal',19.9,34.7,'promos','P',IMG+'burger-bacon.jpg','doble carne,queso,tocino','gluten,lácteos',1050],
['p6','La Bembonera Regular','4 Hamburguesas regulares, 4 papas regulares, salsas',54.9,104.4,'promos','C',IMG+'burger-combo.jpg','carne,queso,papas,salsas','gluten,lácteos,huevo',3200],
['p7','La Bembonera Mediana','4 Hamburguesas medianas, 4 papas regulares, salsas',74.9,123.4,'promos','C',IMG+'burger-classic.jpg','carne,queso,papas,salsas','gluten,lácteos,huevo',3900],
['c1','Combo Clásica','1 Clásica reg + 1 papa reg + gaseosa personal',19.9,0,'combos','',IMG+'burger-combo.jpg','carne,lechuga,tomate','gluten',900],
['h1','Hamburguesa Clásica','Carne a la parrilla, lechuga y tomate',14.9,0,'hamb','',IMG+'burger-combo.jpg','carne,lechuga,tomate,pan','gluten',560],
['h2','Hamburguesa Extrema','Carne, queso, tocino y salsa especial',18.9,0,'hamb','',IMG+'burger-bacon.jpg','carne,queso,tocino','gluten,lácteos',720],
['m1','Menú Bembos Criollo','Hamburguesa, papas y chicha',21.9,0,'menus','',IMG+'burger-grill.jpg','carne,papas,maíz morado','gluten',1000],
['x1','Papas regulares','Papas fritas crocantes',6.9,0,'comp','',IMG+'fries.jpg','papa,sal','ninguno',380],
['x2','Inca Kola personal','Gaseosa zero azúcar 500 ml',4.5,0,'comp','',IMG+'drink.jpg','agua,saborizante','ninguno',0],
['k1','Nuggets x6','Pollo empanizado con salsa',12.9,0,'pollo','',IMG+'fried-chicken.jpg','pollo,pan rallado','gluten,huevo',480],
['l1','Loncherita Bembos','Mini hamburguesa, jugo y fruta',9.9,0,'lonch','',IMG+'burger-combo.jpg','carne,pan,fruta','gluten',420]
].map(a=>({id:a[0],n:a[1],d:a[2],p:a[3],o:a[4],c:a[5],t:a[6],image:a[7],ing:a[8].split(','),al:a[9].split(','),k:a[10]}))
export const COUP={BEMBOSPROMO:{p:.1,t:'10% de descuento'},BEMBOS10:{p:.1,t:'10% de descuento'},BLACK20:{p:.2,min:30,t:'20% en compras desde S/\u00a030'},PAPAS5:{f:5,t:'S/\u00a05 de descuento'},LEAL15:{p:.15,t:'15% (canje de Lealtad)'}}
export const money=n=>'S/\u00a0'+n.toFixed(2)
export const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export const byCat=c=>P.filter(p=>p.c===c||(c==='combos'&&p.c==='black'))
