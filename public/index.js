
const grid = document.querySelector('#car-grid');
    const dialog = document.querySelector('#car-dialog');
    const form = document.querySelector('#car-form');
    const imageInput = document.querySelector('#imagem');
    const imagePreview = document.querySelector('#image-preview');
    const formError = document.querySelector('#form-error');
    const searchInput = document.querySelector('#search');
    const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    const priceInputFormatter = new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    let cars = [];
    let editingId = null;
    let previewUrl = null;
    let toastTimer;
    document.querySelector('#ano').max = String(new Date().getFullYear() + 1);

    function showToast(message) {
      const toast = document.querySelector('#toast');
      toast.textContent = message;
      toast.classList.add('visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3200);
    }

    function showState(title, message, actionLabel) {
      grid.replaceChildren();
      const state = document.createElement('div');
      state.className = 'state';
      const icon = document.createElement('div');
      icon.className = 'state-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = title === 'Não foi possível carregar os veículos' ? '!' : '⌕';
      const heading = document.createElement('h3');
      heading.textContent = title;
      const description = document.createElement('p');
      description.textContent = message;
      state.append(icon, heading, description);
      if (actionLabel) {
        const retry = document.createElement('button');
        retry.className = 'button secondary';
        retry.type = 'button';
        retry.textContent = actionLabel;
        retry.addEventListener('click', loadCars);
        state.append(retry);
      }
      grid.append(state);
    }

    function updateStats() {
      const total = cars.reduce((sum, car) => sum + Number(car.preco || 0), 0);
      document.querySelector('#stat-count').textContent = String(cars.length);
      document.querySelector('#stat-total').textContent = currency.format(total);
      document.querySelector('#stat-average').textContent = currency.format(cars.length ? total / cars.length : 0);
    }

    function addText(parent, tag, className, text) {
      const element = document.createElement(tag);
      if (className) element.className = className;
      element.textContent = text;
      parent.append(element);
      return element;
    }

    function parsePrice(value) {
      const normalized = value.trim();
      if (!/^\d+(?:\.\d{3})*(?:,\d{1,2})?$/.test(normalized)) {
        return null;
      }

      return Number(normalized.replace(/\./g, '').replace(',', '.'));
    }

    function createCarCard(car) {
      const card = document.createElement('article');
      card.className = 'car-card';
      const imageWrap = document.createElement('div');
      imageWrap.className = 'car-image-wrap';
      const image = document.createElement('img');
      image.className = 'car-image';
      image.alt = `${car.marca} ${car.modelo}`;
      image.loading = 'lazy';
      if (typeof car.imagem === 'string' && car.imagem.startsWith('/uploads/')) {
        image.src = car.imagem;
      } else {
        image.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"%3E%3Crect width="640" height="360" fill="%23e9edf3"/%3E%3Cpath d="M170 220h300l-25-72q-7-19-28-19H233q-21 0-28 19z" fill="%23c6ceda"/%3E%3Ccircle cx="230" cy="228" r="27" fill="%238a96a9"/%3E%3Ccircle cx="410" cy="228" r="27" fill="%238a96a9"/%3E%3C/svg%3E';
      }
      const year = document.createElement('span');
      year.className = 'year-badge';
      year.textContent = String(car.ano);
      imageWrap.append(image, year);

      const info = document.createElement('div');
      info.className = 'car-info';
      addText(info, 'p', 'car-make', car.marca);
      addText(info, 'h3', 'car-model', car.modelo);
      addText(info, 'p', 'car-description', car.descricao);
      const contact = document.createElement('a');
      contact.className = 'car-contact';
      contact.href = 'tel:47999664220';
      contact.textContent = 'Para mais informações, consulte o vendedor.';
      info.append(contact);
      const bottom = document.createElement('div');
      bottom.className = 'car-bottom';
      addText(bottom, 'div', 'car-price', currency.format(Number(car.preco)));
      const actions = document.createElement('div');
      actions.className = 'car-actions';

      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'icon-button';
      edit.title = `Editar ${car.marca} ${car.modelo}`;
      edit.setAttribute('aria-label', edit.title);
      edit.textContent = '✎';
      edit.addEventListener('click', () => openEditDialog(car));

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button delete';
      remove.title = `Excluir ${car.marca} ${car.modelo}`;
      remove.setAttribute('aria-label', remove.title);
      remove.textContent = '⌫';
      remove.addEventListener('click', () => deleteCar(car));
      actions.append(edit, remove);
      bottom.append(actions);
      info.append(bottom);
      card.append(imageWrap, info);
      return card;
    }

    function renderCars() {
      const query = searchInput.value.trim().toLocaleLowerCase('pt-BR');
      const filtered = cars.filter((car) => `${car.marca} ${car.modelo} ${car.ano}`.toLocaleLowerCase('pt-BR').includes(query));
      document.querySelector('#result-count').textContent = `(${filtered.length})`;
      grid.replaceChildren();
      if (!cars.length) {
        showState('Sua garagem está vazia', 'Adicione o primeiro veículo para começar a organizar seu estoque.');
        return;
      }
      if (!filtered.length) {
        showState('Nenhum veículo encontrado', 'Tente buscar por outra marca ou modelo.');
        return;
      }
      filtered.forEach((car) => grid.append(createCarCard(car)));
    }

    async function loadCars() {
      showState('Carregando veículos', 'Buscando os veículos cadastrados...');
      try {
        const response = await fetch('/api/cars');
        if (!response.ok) throw new Error('Não foi possível carregar os veículos.');
        const result = await response.json();
        if (!Array.isArray(result)) throw new Error('A resposta do servidor está em um formato inesperado.');
        cars = result;
        updateStats();
        renderCars();
      } catch (error) {
        cars = [];
        updateStats();
        showState('Não foi possível carregar os veículos', error.message, 'Tentar novamente');
      }
    }

    function clearPreview() {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      imagePreview.removeAttribute('src');
      imagePreview.style.display = 'none';
    }

    function openNewDialog() {
      editingId = null;
      form.reset();
      clearPreview();
      formError.style.display = 'none';
      document.querySelector('#dialog-title').textContent = 'Adicionar veículo';
      document.querySelector('#image-hint').textContent = 'JPG, PNG, GIF ou WEBP. Tamanho máximo: 5 MB. Obrigatória.';
      imageInput.required = true;
      document.querySelector('#save-car').textContent = 'Salvar veículo';
      dialog.showModal();
      document.querySelector('#marca').focus();
    }

    function openEditDialog(car) {
      editingId = car._id;
      form.reset();
      clearPreview();
      formError.style.display = 'none';
      document.querySelector('#dialog-title').textContent = 'Editar veículo';
      document.querySelector('#image-hint').textContent = 'Envie uma nova foto apenas se quiser substituir a atual. Máximo: 5 MB.';
      imageInput.required = false;
      document.querySelector('#save-car').textContent = 'Salvar alterações';
      for (const field of ['marca', 'modelo', 'ano', 'preco', 'descricao']) {
        form.elements[field].value = car[field];
      }
      form.elements.preco.value = priceInputFormatter.format(Number(car.preco));
      if (typeof car.imagem === 'string' && car.imagem.startsWith('/uploads/')) {
        imagePreview.src = car.imagem;
        imagePreview.style.display = 'block';
      }
      dialog.showModal();
      document.querySelector('#marca').focus();
    }

    async function deleteCar(car) {
      if (!window.confirm(`Excluir ${car.marca} ${car.modelo} do estoque? Esta ação não pode ser desfeita.`)) return;
      try {
        const response = await fetch(`/api/cars/${encodeURIComponent(car._id)}`, { method: 'DELETE' });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || 'Não foi possível excluir o veículo.');
        }
        showToast('Veículo excluído com sucesso.');
        await loadCars();
      } catch (error) {
        showToast(error.message);
      }
    }

    document.querySelector('#add-car').addEventListener('click', openNewDialog);
    document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
    document.querySelector('#cancel-dialog').addEventListener('click', () => dialog.close());
    searchInput.addEventListener('input', renderCars);
    dialog.addEventListener('close', clearPreview);

    imageInput.addEventListener('change', () => {
      clearPreview();
      const file = imageInput.files[0];
      if (file) {
        previewUrl = URL.createObjectURL(file);
        imagePreview.src = previewUrl;
        imagePreview.style.display = 'block';
      }
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      formError.style.display = 'none';
      const formData = new FormData(form);
      const price = parsePrice(form.elements.preco.value);
      if (price === null || !Number.isFinite(price)) {
        formError.textContent = 'Informe um preço válido, como 66.990,00 ou 123,99.';
        formError.style.display = 'block';
        form.elements.preco.focus();
        return;
      }
      formData.set('preco', String(price));
      if (!imageInput.files.length) formData.delete('imagem');
      const endpoint = editingId ? `/api/cars/${encodeURIComponent(editingId)}` : '/api/cars';
      const saveButton = document.querySelector('#save-car');
      saveButton.disabled = true;
      saveButton.textContent = 'Salvando...';
      try {
        const response = await fetch(endpoint, { method: editingId ? 'PUT' : 'POST', body: formData });
        const result = response.status === 204 ? null : await response.json();
        if (!response.ok) throw new Error(result?.error || 'Não foi possível salvar o veículo.');
        dialog.close();
        showToast(editingId ? 'Veículo atualizado com sucesso.' : 'Veículo adicionado com sucesso.');
        await loadCars();
      } catch (error) {
        formError.textContent = error.message;
        formError.style.display = 'block';
      } finally {
        saveButton.disabled = false;
        saveButton.textContent = editingId ? 'Salvar alterações' : 'Salvar veículo';
      }
    });

    loadCars();