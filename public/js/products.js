// Products list: highlight edited quantities and enable the single Update button
// only when something changed.
(function () {
  var inputs = Array.prototype.slice.call(document.querySelectorAll('.qty-input'));
  var button = document.getElementById('bulk-update-btn');
  var note = document.getElementById('unsaved-note');

  function refresh() {
    var changed = 0;
    inputs.forEach(function (input) {
      var isChanged = input.value !== input.dataset.original;
      var row = input.closest('tr');
      row.classList.toggle('table-warning', isChanged);
      row.classList.toggle('row-changed', isChanged);
      if (isChanged) changed++;
    });
    if (button) button.disabled = changed === 0;
    if (note) note.classList.toggle('d-none', changed === 0);
  }

  if (inputs.length) {
    inputs.forEach(function (input) { input.addEventListener('input', refresh); });
    refresh(); // starts disabled; without JS the button simply stays enabled
  }
})();
