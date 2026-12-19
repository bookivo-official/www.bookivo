'use strict';
(function (w) {
  w.Bookivo.Api.cart = {
    async get() { return w.Bookivo.CartStore.getItems().filter(id=>id!=='book-4'); },
    async add(id) { if(id==='book-4')return; w.Bookivo.CartStore.add(id); return w.Bookivo.CartStore.getItems().filter(id=>id!=='book-4'); },
    async remove(id) { w.Bookivo.CartStore.remove(id); return w.Bookivo.CartStore.getItems().filter(id=>id!=='book-4'); },
    async clear() { w.Bookivo.CartStore.clear(); return []; }
  };
})(window);

