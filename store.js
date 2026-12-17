import { supabase } from "./supabase-config.js";

/* FU CUSTOMER STORE — prototype design + live Supabase data */
const $ = (s, root=document) => root.querySelector(s);
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK");
const safe = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const list = v => Array.isArray(v) ? v : [];
let products = [], current = null, currentCollection = "All";
let currentFilters = { gender:"all", style:"all", type:"all" };
let selectedSize = "", selectedColor = "", qty = 1, cart = [];
try { cart = JSON.parse(localStorage.getItem("fu_cart") || "[]"); } catch { cart = []; }

function mapProduct(p) {
  return {...p, code:p.product_code||"", price:Number(p.selling_price||0), cost:Number(p.purchase_cost||0),
    style:p.style_type||"", type:p.product_type||(/shawl|pashmina/i.test((p.category||"")+" "+(p.name||""))?"Shawl":"Suit"),
    image:p.main_image||"", gallery:list(p.gallery_images), sizes:list(p.sizes), colors:list(p.colors), gender:p.gender||""};
}
function images(p) { return [...new Set([p.image,...p.gallery].filter(x=>typeof x==="string" && /^https?:\/\//i.test(x)))]; }
function toast(message) {
  let el=$("#toast"); if(!el){el=document.createElement("div");el.id="toast";document.body.appendChild(el);}
  el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600);
}
function hideViews(){["homeView","collectionView","productView"].forEach(id=>{const el=$("#"+id);if(el)el.style.display="none";});}
function home(){hideViews();$("#homeView").style.display="block";window.scrollTo({top:0,behavior:"smooth"});}
function matches(p,filter=currentCollection){
  const gender=String(p.gender||"").toLowerCase(),style=String(p.style||"").toLowerCase(),type=String(p.type||"").toLowerCase(),f=String(filter||"All").toLowerCase();
  const collectionMatch=f==="all"||(f==="men"&&gender==="men")||(f==="women"&&gender==="women")||(f==="traditional"&&style==="traditional")||(f==="western"&&style==="western")||(f==="shawls"&&type==="shawl")||(f==="suits"&&type==="suit");
  return collectionMatch&&(currentFilters.gender==="all"||gender===currentFilters.gender)&&(currentFilters.style==="all"||style===currentFilters.style)&&(currentFilters.type==="all"||type===currentFilters.type);
}
function productCard(p){
  const src=images(p)[0];
  return `<article class="product"><button class="product-open" type="button" data-open="${safe(p.id)}" aria-label="View ${safe(p.name)}"><div class="product-art">${src?`<img src="${safe(src)}" alt="${safe(p.name)}" loading="lazy">`:'<span class="fabric-fallback">FU</span>'}${p.is_new_arrival?'<span class="tag">NEW ARRIVAL</span>':p.is_featured?'<span class="tag">BEST PICK</span>':''}</div><div class="product-info"><small>${safe(p.gender)} · ${safe(p.type)}</small><h3>${safe(p.name)}</h3><div class="price">${money(p.price)}</div></div></button></article>`;
}
function bindProductButtons(root){root.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openProduct(b.dataset.open)));}
function renderHome(){
  const featured=products.filter(p=>p.is_featured).slice(0,4),newest=products.filter(p=>p.is_new_arrival).slice(0,4);
  $("#bestProducts").innerHTML=(featured.length?featured:products.slice(0,4)).map(productCard).join("")||'<p class="empty-state">New FU pieces will appear here soon.</p>';
  $("#newProducts").innerHTML=(newest.length?newest:products.slice(0,4)).map(productCard).join("")||'<p class="empty-state">New arrivals will appear here soon.</p>';
  bindProductButtons($("#bestProducts"));bindProductButtons($("#newProducts"));
}
function collection(filter="All",reset=true){
  currentCollection=filter;if(reset)currentFilters={gender:"all",style:"all",type:"all"};hideViews();$("#collectionView").style.display="block";
  $("#collectionTitle").textContent=filter==="All"?"All Collections":filter+" Collection";$("#collectionDescription").textContent="Explore FU shawls and suits, selected for timeless style.";renderCollection();window.scrollTo({top:0,behavior:"smooth"});
}
function renderCollection(){
  const toolbar=$("#collectionFilters");toolbar.innerHTML=`<div class="filter-row"><label>Gender <select id="filterGender"><option value="all">All</option><option value="men">Men</option><option value="women">Women</option></select></label><label>Style <select id="filterStyle"><option value="all">All styles</option><option value="traditional">Traditional</option><option value="western">Western</option></select></label><label>Product <select id="filterType"><option value="all">All products</option><option value="shawl">Shawls</option><option value="suit">Suits</option></select></label><button class="filter-chip" id="resetFilters" type="button">Reset filters</button></div>`;
  $("#filterGender").value=currentFilters.gender;$("#filterStyle").value=currentFilters.style;$("#filterType").value=currentFilters.type;
  $("#filterGender").onchange=e=>{currentFilters.gender=e.target.value;renderCollectionGrid();};$("#filterStyle").onchange=e=>{currentFilters.style=e.target.value;renderCollectionGrid();};$("#filterType").onchange=e=>{currentFilters.type=e.target.value;renderCollectionGrid();};
  $("#resetFilters").onclick=()=>{currentFilters={gender:"all",style:"all",type:"all"};renderCollection();};renderCollectionGrid();
}
function renderCollectionGrid(){const items=products.filter(p=>matches(p));$("#collectionProducts").innerHTML=items.map(productCard).join("")||'<div class="empty-state">No products in this collection yet.</div>';bindProductButtons($("#collectionProducts"));}
function openProduct(id){current=products.find(p=>String(p.id)===String(id));if(!current)return;qty=1;selectedSize=current.sizes[0]||"";selectedColor=current.colors[0]||"";hideViews();$("#productView").style.display="block";renderProductDetail();window.scrollTo({top:0,behavior:"smooth"});}
function renderProductDetail(){
  const p=current,pics=images(p);$("#detailCategory").textContent=[p.gender,p.style,p.type].filter(Boolean).join(" / ").toUpperCase()||"FU COLLECTION";$("#detailName").textContent=p.name;$("#detailPrice").textContent=money(p.price);$("#detailDescription").textContent=p.description||"A timeless FU piece, selected for quality and refined style.";$("#detailFabric").textContent=p.fabric||"Premium selected fabric";$("#detailQty").textContent=qty;
  $("#galleryMain").innerHTML=pics[0]?`<img class="detail-main-image" src="${safe(pics[0])}" alt="${safe(p.name)}">`:'<div class="fabric-shape"></div>';
  $("#detailSpecs").innerHTML=(p.code?`<li>Product code: ${safe(p.code)}</li>`:"")+(p.fabric?`<li>Fabric: ${safe(p.fabric)}</li>`:"")+"<li>Cash on Delivery available across Pakistan</li>";
  const thumbRoot=$(".thumb-row");thumbRoot.innerHTML=pics.map((src,i)=>`<button type="button" class="thumb ${i===0?'active':''}" data-thumb="${i}"><img src="${safe(src)}" alt="Product photo ${i+1}"></button>`).join("");
  thumbRoot.querySelectorAll("[data-thumb]").forEach(b=>b.onclick=()=>{thumbRoot.querySelectorAll(".thumb").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#galleryMain").innerHTML=`<img class="detail-main-image" src="${safe(pics[Number(b.dataset.thumb)])}" alt="${safe(p.name)}">`;});
  $("#sizeOptions").innerHTML=p.sizes.map(v=>`<button type="button" class="option ${v===selectedSize?'selected':''}" data-size="${safe(v)}">${safe(v)}</button>`).join("")||'<span class="admin-note">Standard size</span>';
  $("#colorOptions").innerHTML=p.colors.map(v=>`<button type="button" class="option ${v===selectedColor?'selected':''}" data-color="${safe(v)}">${safe(v)}</button>`).join("")||'<span class="admin-note">As shown</span>';
  $("#sizeOptions").querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{selectedSize=b.dataset.size;renderProductDetail();});$("#colorOptions").querySelectorAll("[data-color]").forEach(b=>b.onclick=()=>{selectedColor=b.dataset.color;renderProductDetail();});
  $("#relatedProducts").innerHTML=products.filter(x=>x.id!==p.id&&(x.type===p.type||x.gender===p.gender)).slice(0,4).map(productCard).join("");bindProductButtons($("#relatedProducts"));
}
function changeQty(n){qty=Math.max(1,Math.min(20,qty+n));$("#detailQty").textContent=qty;}
function addCurrentToCart(){if(!current)return;const existing=cart.find(x=>String(x.id)===String(current.id)&&x.size===selectedSize&&x.color===selectedColor);if(existing)existing.qty=Math.min(20,existing.qty+qty);else cart.push({id:current.id,name:current.name,price:current.price,qty,size:selectedSize,color:selectedColor,image:images(current)[0]||""});saveCart();toast("Added to your bag.");}
function saveCart(){localStorage.setItem("fu_cart",JSON.stringify(cart));renderCart();}
function openCart(){$("#cartDrawer").classList.add("open");renderCart();}function closeCart(){$("#cartDrawer").classList.remove("open");}
function renderCart(){
  $("#bagCount").textContent=cart.reduce((a,x)=>a+x.qty,0);$("#cartTotal").textContent=money(cart.reduce((a,x)=>a+x.price*x.qty,0));
  $("#cartItems").innerHTML=cart.map((x,i)=>`<div class="cart-line"><div class="cart-thumb">${x.image?`<img src="${safe(x.image)}" alt="">`:""}</div><div class="cart-line-copy"><strong>${safe(x.name)}</strong><small>${safe(x.size||"Standard")} · ${safe(x.color||"As shown")} · Qty ${x.qty}</small><small>${money(x.price*x.qty)}</small><button type="button" class="filter-chip" data-remove="${i}">Remove</button></div></div>`).join("")||'<div class="empty-state">Your bag is waiting for something special.</div>';
  $("#cartItems").querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart.splice(Number(b.dataset.remove),1);saveCart();});
}
function checkout(){if(!cart.length){toast("Your bag is empty.");return;}closeCart();$("#checkoutModal").classList.add("show");}
function closeModal(id){$("#"+id)?.classList.remove("show");}
async function placeOrder(event){
  event.preventDefault();const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),values=new FormData(form);button.disabled=true;button.textContent="PLACING ORDER…";
  const {data,error}=await supabase.rpc("place_guest_order",{p_customer_name:String(values.get("name")||"").trim(),p_phone:String(values.get("phone")||"").trim(),p_address:String(values.get("address")||"").trim(),p_city:String(values.get("city")||"").trim(),p_email:String(values.get("email")||"").trim(),p_items:cart.map(x=>({product_id:x.id,quantity:x.qty}))});
  if(error||!data?.success){toast(error?.message||"Order could not be placed. Please try again.");button.disabled=false;button.textContent="Place Order";return;}
  cart=[];saveCart();closeModal("checkoutModal");toast("Order placed successfully · "+(data.order_code||"FU"));home();
}
async function loadProducts(){
  $("#bestProducts").innerHTML='<p class="empty-state">Loading FU collection…</p>';
  const {data,error}=await supabase.from("products").select("*").eq("is_active",true).order("created_at",{ascending:false});
  if(error){console.error("FU products load failed:",error);$("#bestProducts").innerHTML='<p class="empty-state">Products could not be loaded. Please refresh.</p>';return;}
  products=(data||[]).map(mapProduct);renderHome();
}
function init(){renderCart();$("#checkoutForm")?.addEventListener("submit",placeOrder);$("#checkoutModal")?.addEventListener("click",e=>{if(e.target.id==="checkoutModal")closeModal("checkoutModal");});$("#cartDrawer")?.addEventListener("click",e=>{if(e.target.id==="cartDrawer")closeCart();});loadProducts();}
const FU={home,collection,openProduct,backToCollection:()=>collection(currentCollection,false),changeQty,addCurrentToCart,buyCurrent:()=>{addCurrentToCart();openCart();},openCart,closeCart,checkout,closeModal,placeOrder,toast};window.FU=FU;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
