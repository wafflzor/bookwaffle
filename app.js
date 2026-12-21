const API="https://gutendex.com/books/",KEY="bookwaffle.saved.v2";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let saved=readSaved(),nextUrl=null,activeTopic="",query="",loading=false,requestController=null,requestSequence=0;
function readSaved(){try{const value=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(value)?value.filter(b=>b&&Number.isInteger(Number(b.id))&&Number(b.id)>0):[]}catch{return[]}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(saved))}catch{} updateCount()}
function updateCount(){$$(".saved-count").forEach(el=>el.textContent=saved.length)}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function authors(b){return(b.authors||[]).map(a=>a.name).join(", ")||"Unknown author"}
function safeHttps(value){if(typeof value!=="string"||!value)return"";try{const u=new URL(value);return u.protocol==="https:"?u.href:""}catch{return""}}
function cover(b){return safeHttps(b.formats?.["image/jpeg"]||b.formats?.["image/png"]||"")}
function compact(n){return new Intl.NumberFormat("en",{notation:"compact",maximumFractionDigits:1}).format(n||0)}
function epub(b){return safeHttps(b.formats?.["application/epub+zip"]||b.formats?.["application/epub+zip; charset=utf-8"]||"")}
function readable(b){let f=b.formats||{};return safeHttps(f["text/html"]||f["text/html; charset=utf-8"]||f["text/plain; charset=utf-8"]||"")}
function toast(t){let el=$("#toast");if(!el)return;el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
function fallback(b){return `<div class="cover-fallback"><b>BOOKWAFFLE</b><strong>${esc(b.title||"Untitled")}</strong><small>${esc(authors(b))}</small></div>`}
function card(b){let image=cover(b),is=saved.some(x=>Number(x.id)===Number(b.id));return `<article class="book-card"><button class="bookmark ${is?"saved":""}" data-save="${b.id}" aria-label="Toggle bookmark">${is?"★":"☆"}</button><a href="book.html?id=${b.id}"><div class="cover">${image?`<img class="cover-image" data-book-id="${b.id}" loading="lazy" src="${esc(image)}" alt="Cover of ${esc(b.title)}">`:fallback(b)}</div></a><a class="card-title" href="book.html?id=${b.id}">${esc(b.title)}</a><p class="card-author">${esc(authors(b))}</p><span class="downloads">↓ ${compact(b.download_count)} reads</span></article>`}
function render(list,el=$("#bookGrid")){
 if(!el)return;
 if(!list.length){el.innerHTML='<div class="empty"><h2>Your shelf is waiting</h2><p>Save books with the star button and they will appear here.</p><a class="btn primary" href="explore.html">Explore books</a></div>';updateCount();return}
 el.innerHTML=list.map(card).join("");
 el.querySelectorAll("[data-save]").forEach(btn=>btn.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();toggleSaved(Number(btn.dataset.save),list)}));
 el.querySelectorAll("img.cover-image").forEach(img=>img.addEventListener("error",()=>{const book=list.find(b=>b.id===Number(img.dataset.bookId));if(book)img.parentElement.innerHTML=fallback(book)},{once:true}));
 updateCount()
}
function toggleSaved(id,source=[]){
 id=Number(id);const book=source.find(b=>Number(b.id)===id)||saved.find(b=>Number(b.id)===id);if(!Number.isInteger(id)||!book)return;
 const i=saved.findIndex(b=>Number(b.id)===id);
 if(i>=0){saved.splice(i,1);toast("Removed from saved shelf")}else{saved.unshift(book);toast("Saved to your shelf")}
 persist();
 if(document.body.dataset.page==="saved")render(saved);
 else{const btn=$(`[data-save="${id}"]`);if(btn){const active=saved.some(b=>Number(b.id)===id);btn.classList.toggle("saved",active);btn.textContent=active?"★":"☆"}}
 const detailButton=$("#detailSave");if(detailButton){const active=saved.some(b=>Number(b.id)===id);detailButton.textContent=active?"★ Saved":"☆ Save book"}
}
async function fetchBooks(url=API,append=false){
 const grid=$("#bookGrid");if(!grid)return;
 let safeUrl;try{safeUrl=new URL(url,API);if(safeUrl.origin!==new URL(API).origin||!safeUrl.pathname.startsWith("/books/"))throw Error("Invalid API URL")}catch{grid.innerHTML='<div class="empty"><h2>Invalid library request</h2><p>Please try your search again.</p></div>';return}
 if(requestController)requestController.abort();requestController=new AbortController();const controller=requestController,sequence=++requestSequence;loading=true;
 if(!append)grid.innerHTML='<div class="loading">Finding good reads…</div>';
 try{
  const r=await fetch(safeUrl.toString(),{signal:controller.signal});if(!r.ok)throw Error("API error");const d=await r.json();if(sequence!==requestSequence)return;
  nextUrl=d.next;const list=append?(window.currentBooks||[]).concat(d.results||[]):(d.results||[]);window.currentBooks=list;
  if(!list.length){grid.innerHTML='<div class="empty"><h2>No books found</h2><p>Try a different keyword or browse another shelf.</p></div>'}else render(list,grid);
  const load=$("#loadMore");if(load)load.hidden=!nextUrl;const count=$("#resultCount");if(count)count.textContent=`${list.length} books`;
 }catch(e){if(e.name==="AbortError")return;grid.innerHTML='<div class="empty"><h2>Library connection hiccup</h2><p>Could not connect to Gutendex. Check your connection and try again.</p><button class="btn" id="retryBooks">Retry</button></div>';$("#retryBooks")?.addEventListener("click",()=>fetchBooks(makeUrl()))}
 finally{if(sequence===requestSequence){loading=false;const b=$("#loadMore");if(b)b.disabled=false}}
}
function makeUrl(){let u=new URL(API);if(query)u.searchParams.set("search",query);if(activeTopic)u.searchParams.set("topic",activeTopic);return u.toString()}
function initExplore(){let form=$("#searchForm"),input=$("#searchInput");form?.addEventListener("submit",e=>{e.preventDefault();query=input.value.trim();fetchBooks(makeUrl())});$$("[data-topic]").forEach(b=>b.addEventListener("click",()=>{activeTopic=b.dataset.topic;$$("[data-topic]").forEach(x=>x.classList.toggle("active",x===b));fetchBooks(makeUrl())}));$("#loadMore")?.addEventListener("click",()=>{if(nextUrl&&!loading){$("#loadMore").disabled=true;fetchBooks(nextUrl,true)}});fetchBooks()}
async function initHome(){await fetchBooks(API);let g=$("#bookGrid");if(g&&window.currentBooks)render(window.currentBooks.slice(0,10),g)}
function initSaved(){let g=$("#bookGrid");if(!saved.length){g.innerHTML='<div class="empty"><h2>Your shelf is waiting</h2><p>Save books with the star button and they will appear here.</p><a class="btn primary" href="explore.html">Explore books</a></div>'}else render(saved,g)}
async function initBook(){let id=new URLSearchParams(location.search).get("id"),box=$("#bookDetail");if(!id||!/^\d+$/.test(id)||!box){box.innerHTML='<div class="empty"><h2>Book not found</h2><p>Choose a book from the library.</p><a class="btn" href="explore.html">Explore books</a></div>';return}box.innerHTML='<div class="loading">Loading book details…</div>';try{let r=await fetch(API+id);if(!r.ok)throw Error();let b=await r.json(),image=cover(b),tags=[...(b.subjects||[]),...(b.bookshelves||[])].slice(0,18),ep=epub(b),read=readable(b);box.innerHTML=`<div class="detail-layout"><div>${image?`<img class="detail-cover" id="detailCover" src="${esc(image)}" alt="Book cover">`:`<div class="detail-cover cover-fallback">${fallback(b)}</div>`}</div><div class="detail-copy"><div class="eyebrow">Book details · Gutenberg #${b.id}</div><h1>${esc(b.title)}</h1><p class="muted">${(b.authors||[]).map(a=>`${esc(a.name)} ${a.birth_year||a.death_year?`(${a.birth_year||"?"}–${a.death_year||"?"})`:""}`).join("<br>")||"Unknown author"}</p><div class="tags">${tags.map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div><p class="muted">↓ ${compact(b.download_count)} downloads · Languages: ${esc((b.languages||[]).join(", "))}</p><div class="actions"><a class="btn amber ${ep?"":"disabled"}" ${ep?`href="${esc(ep)}" download target="_blank" rel="noopener"`:"aria-disabled=true"}>${ep?"Download EPUB":"EPUB Unavailable"}</a>${read?`<a class="btn" href="${esc(read)}" target="_blank" rel="noopener">Read Online ↗</a>`:""}<button class="btn" id="detailSave">${saved.some(x=>Number(x.id)===Number(b.id))?"★ Saved":"☆ Save book"}</button><button class="btn" id="paperbackButton" type="button">Buy Paperback · Coming soon</button></div><div class="info-box">This edition is provided through Project Gutenberg. BookWaffle does not host the book files.</div></div></div>`;$("#detailSave").onclick=()=>toggleSaved(b.id,[b]);$("#detailCover")?.addEventListener("error",()=>{$("#detailCover").outerHTML=fallback(b)},{once:true});$("#paperbackButton")?.addEventListener("click",()=>toast("Paperback links are coming soon."));}catch(e){box.innerHTML='<div class="empty"><h2>Could not load this book</h2><p>Please return to the library and try again.</p><a class="btn" href="explore.html">Back to Explore</a></div>'}}
document.addEventListener("DOMContentLoaded",()=>{updateCount();let page=document.body.dataset.page;if(page==="home")initHome();if(page==="explore")initExplore();if(page==="saved")initSaved();if(page==="book")initBook();$$("[data-year]").forEach(x=>x.textContent=new Date().getFullYear())});
