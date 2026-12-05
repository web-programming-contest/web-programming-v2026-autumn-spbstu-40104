const result = document.getElementById('result');
const buttons = document.getElementById('buttons');

document.getElementById('ok').onclick = function () {
  result.textContent = 'Действие подтверждено.';
  buttons.style.display = 'none';
};

document.getElementById('cancel').onclick = function () {
  result.textContent = 'Действие отменено.';
  buttons.style.display = 'none';
};
