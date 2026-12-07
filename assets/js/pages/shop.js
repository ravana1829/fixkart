(function () {
  const FK = window.FK;
  FK.renderHeader('shop');
  FK.renderFooter();

  const state = {
    q: FK.qs('q') || '',
    cats: FK.qs('cat') ? [FK.qs('cat')] : [],
    max: 0, inStock: false, sort: 'featured'
  };
  const maxPrice = Math.max(...FK.db().products.map(p => p.price));
  const rangeTop = Math.ceil(maxPrice / 5000) * 5000;
  state.max = rangeTop;

  FK.$('#shopMain').innerHTML = `
    <div class="shop-layout">
      <aside class="card card-pad filters">
        <h4>Search</h4>
        <input id="fQ" placeholder="Product or brand" value="${FK.esc(state.q)}">
        <h4>Category</h4>
        <div id="fCats">${FK.CATEGORIES.map(c => `<label class="check"><input type="checkbox" value="${c.id}" ${state.cats.includes(c.id) ? 'checked' : ''}> ${c.icon} ${c.name}</label>`).join('')}</div>
        <h4>Max price: <span id="fMaxLbl"></span></h4>
        <input type="range" id="fMax" min="500" max="${rangeTop}" step="500" value="${rangeTop}">
        <h4>Availability</h4>
        <label class="check"><input type="checkbox" id="fStock"> In stock only</label>
        <button class="btn btn-ghost btn-sm btn-block mt" id="fClear">Clear filters</button>
      </aside>
      <section>
        <div class="toolbar"><span class="muted" id="resultCount"></span>
          <select id="fSort"><option value="featured">Sort: Featured</option><option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option><option value="rating">Top rated</option><option value="discount">Biggest discount</option></select></div>
        <div class="pgrid" id="grid"></div>
      </section>
    </div>`;

  function render() {
    const q = state.q.trim().toLowerCase();
    let list = FK.db().products.filter(p =>
      (!q || (p.name + ' ' + p.brand + ' ' + FK.cat(p.cat).name).toLowerCase().includes(q)) &&
      (!state.cats.length || state.cats.includes(p.cat)) &&
      p.price <= state.max &&
      (!state.inStock || p.stock > 0));
    const s = state.sort;
    list.sort((a, b) =>
      s === 'low' ? a.price - b.price :
      s === 'high' ? b.price - a.price :
      s === 'rating' ? b.rating - a.rating :
      s === 'discount' ? (b.mrp - b.price) / b.mrp - (a.mrp - a.price) / a.mrp :
      (b.featured - a.featured) || (b.stock > 0) - (a.stock > 0));
    FK.$('#fMaxLbl').textContent = FK.money(state.max);
    FK.$('#resultCount').textContent = `${list.length} product${list.length === 1 ? '' : 's'} found`;
    FK.$('#shopTitle').textContent = state.cats.length === 1 ? FK.cat(state.cats[0]).name : q ? `Results for “${state.q}”` : 'All Products';
    FK.$('#grid').innerHTML = list.length ? list.map(FK.productCard).join('')
      : FK.emptyState('🔎', 'No products match', 'Try removing a filter or searching another word.');
  }

  FK.$('#fQ').oninput = e => { state.q = e.target.value; render(); };
  FK.$('#fCats').onchange = () => { state.cats = FK.$$('#fCats input:checked').map(i => i.value); render(); };
  FK.$('#fMax').oninput = e => { state.max = +e.target.value; render(); };
  FK.$('#fStock').onchange = e => { state.inStock = e.target.checked; render(); };
  FK.$('#fSort').onchange = e => { state.sort = e.target.value; render(); };
  FK.$('#fClear').onclick = () => {
    state.q = ''; state.cats = []; state.max = rangeTop; state.inStock = false;
    FK.$('#fQ').value = ''; FK.$$('#fCats input').forEach(i => (i.checked = false)); FK.$('#fMax').value = rangeTop; FK.$('#fStock').checked = false;
    history.replaceState(null, '', 'shop.html'); render();
  };
  render();
  FK.onSync = render;
})();
