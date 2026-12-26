(function () {
  const FK = window.FK;
  FK.renderHeader('home');
  FK.renderFooter();

  function render() {
    const d = FK.db();
    FK.$('#statProducts').textContent = d.products.filter(p => p.stock > 0).length + '+';
    FK.$('#cats').innerHTML = FK.CATEGORIES.map(c => `
      <a class="cat-card" href="shop.html?cat=${c.id}">
        <span class="cat-ic" style="${FK.grad(c.id)}">${FK.img(c.id)}</span>
        <b>${c.name}</b><small>${c.ta}</small></a>`).join('');
    FK.$('#brands').innerHTML = FK.CATEGORIES.map(c => `
      <div class="brand-card">
        <a class="brand-top" href="repair.html?cat=${c.id}">
          <span class="brand-img" style="${FK.grad(c.id)}">${FK.img(c.id)}</span>
          <span><b>${c.name}</b><small>${c.ta}</small></span></a>
        <div class="brand-list">${c.brands.map(b => `<span>${FK.esc(b)}</span>`).join('')}</div>
        <a class="link" href="repair.html?cat=${c.id}">Book ${c.name} repair →</a>
      </div>`).join('');
    const feat = d.products.filter(p => p.featured).slice(0, 8);
    FK.$('#featured').innerHTML = feat.map(FK.productCard).join('');
    // fill pincode text in CTA
    const cta = FK.$('.cta-band p');
    cta.textContent = `Book a pickup in under 2 minutes. Now serving ${FK.CONFIG.pinPrefix}xxx pincodes in ${FK.CONFIG.city} (pilot area).`;
  }
  render();
  FK.onSync = render;
})();
