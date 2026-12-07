
"use strict";

(() => {
  const form = document.querySelector("#product-form");
  if (!form) return;

  const sizeError = document.querySelector("#size-error");
  const quantityInput = document.querySelector("#quantity");
  const quantityError = document.querySelector("#quantity-error");

  const bagCount = document.querySelector("#bag-count");
  const bagStatus = document.querySelector("#bag-status");
  const bagItems = document.querySelector("#bag-items");
  const bagTotal = document.querySelector("#bag-total");
  const clearBag = document.querySelector("#clear-bag");
  const checkoutButton = document.querySelector("#checkout-button");

  const orderHistoryStatus = document.querySelector("#order-history-status");
  const orderList = document.querySelector("#order-list");

  const sizes = ["S", "M", "L", "XL"];
  const productPrice = 28;
  const storageKey = "everydayDemoOrdersV1";
  const bag = [];

  let orders = loadOrders();

  const money = (amount) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);

  function loadOrders() {
    try {
      const savedOrders = localStorage.getItem(storageKey);

      if (!savedOrders) {
        return [];
      }

      const parsedOrders = JSON.parse(savedOrders);
      return Array.isArray(parsedOrders) ? parsedOrders : [];
    } catch (error) {
      return [];
    }
  }

  function saveOrders() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(orders));
      return true;
    } catch (error) {
      bagStatus.textContent =
        "Your browser could not save this order. Check your browser storage settings and try again.";
      return false;
    }
  }

  function renderBag() {
    bagCount.textContent = String(bag.length);
    clearBag.disabled = bag.length === 0;
    checkoutButton.disabled = bag.length === 0;

    bagItems.replaceChildren();

    sizes.forEach((size) => {
      const quantity = bag.filter((item) => item === size).length;

      if (quantity === 0) {
        return;
      }

      const item = document.createElement("li");
      item.textContent =
        `White T-shirt · Size ${size} · Quantity ${quantity}`;
      bagItems.append(item);
    });

    const total = bag.length * productPrice;
    bagTotal.textContent = `Demo total: ${money(total)}`;
  }

  function createOrderReference() {
    const timePart = Date.now().toString(36).toUpperCase();
    const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();

    return `ED-${timePart}-${randomPart}`;
  }

  function renderOrderHistory() {
    orderList.replaceChildren();

    if (orders.length === 0) {
      orderHistoryStatus.textContent = "No saved demo orders yet.";
      return;
    }

    orderHistoryStatus.textContent =
      `${orders.length} saved demo ${orders.length === 1 ? "order" : "orders"}.`;

    orders.forEach((order) => {
      const card = document.createElement("article");
      card.className = "order-card";

      const heading = document.createElement("h3");
      heading.textContent = `Order ${order.reference}`;

      const date = document.createElement("p");
      date.className = "order-date";

      const orderDate = new Date(order.createdAt);
      date.textContent = Number.isNaN(orderDate.getTime())
        ? "Date unavailable"
        : `Placed ${orderDate.toLocaleString()}`;

      const itemsHeading = document.createElement("h4");
      itemsHeading.textContent = "Items";

      const itemsList = document.createElement("ul");
      itemsList.className = "order-items";

      order.items.forEach((item) => {
        const listItem = document.createElement("li");
        listItem.textContent =
          `White T-shirt · Size ${item.size} · Quantity ${item.quantity}`;
        itemsList.append(listItem);
      });

      const total = document.createElement("p");
      total.className = "order-total";
      total.textContent = `Order total: ${money(order.total)}`;

      card.append(heading, date, itemsHeading, itemsList, total);
      orderList.append(card);
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const selected = form.querySelector('input[name="size"]:checked');
    const quantity = Number(quantityInput.value);

    if (!selected || !sizes.includes(selected.value)) {
      sizeError.hidden = false;

      form.querySelectorAll('input[name="size"]').forEach((input) => {
        input.setAttribute("aria-invalid", "true");
      });

      form.querySelector('input[name="size"]').focus();
      return;
    }

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      quantityError.hidden = false;
      quantityInput.setAttribute("aria-invalid", "true");
      quantityInput.focus();
      return;
    }

    sizeError.hidden = true;
    quantityError.hidden = true;

    form.querySelectorAll('input[name="size"]').forEach((input) => {
      input.removeAttribute("aria-invalid");
    });

    quantityInput.removeAttribute("aria-invalid");

    for (let i = 0; i < quantity; i += 1) {
      bag.push(selected.value);
    }

    renderBag();

    const itemWord = quantity === 1 ? "shirt" : "shirts";
    bagStatus.textContent =
      `Added ${quantity} ${itemWord} in size ${selected.value} to your demo bag.`;
  });

  form.addEventListener("change", () => {
    sizeError.hidden = true;
    quantityError.hidden = true;

    form.querySelectorAll('input[name="size"]').forEach((input) => {
      input.removeAttribute("aria-invalid");
    });

    quantityInput.removeAttribute("aria-invalid");
  });

  clearBag.addEventListener("click", () => {
    bag.length = 0;
    renderBag();

    bagStatus.textContent =
      "Your demo bag is empty. Choose a size to try it again.";

    form.querySelector('input[name="size"]:checked')?.focus();
  });

  checkoutButton.addEventListener("click", () => {
    if (bag.length === 0) {
      bagStatus.textContent =
        "Your demo bag is empty. Add a shirt before placing an order.";
      return;
    }

    const orderItems = sizes
      .map((size) => {
        const quantity = bag.filter((item) => item === size).length;

        if (quantity === 0) {
          return null;
        }

        return {
          size,
          quantity,
          unitPrice: productPrice,
        };
      })
      .filter(Boolean);

    const order = {
      reference: createOrderReference(),
      createdAt: new Date().toISOString(),
      items: orderItems,
      total: bag.length * productPrice,
    };

    orders.unshift(order);

    if (!saveOrders()) {
      orders.shift();
      return;
    }

    bag.length = 0;
    renderBag();
    renderOrderHistory();

    bagStatus.textContent =
      `Your demo order was saved! Your reference number is ${order.reference}. Your total is ${money(order.total)}.`;

    quantityInput.value = "1";
  });

  const productGallery = document.querySelector(".product-gallery");
  const galleryThumbnails = document.querySelectorAll(".gallery-thumbnail");
  const galleryLabel = document.querySelector(".visual-label > :last-child");

  galleryThumbnails.forEach((thumbnail) => {
    thumbnail.addEventListener("click", () => {
      const detailView =
        thumbnail.getAttribute("aria-label") === "Detail view";

      galleryThumbnails.forEach((option) => {
        const isSelected = option === thumbnail;

        option.classList.toggle("is-active", isSelected);

        if (isSelected) {
          option.setAttribute("aria-current", "true");
        } else {
          option.removeAttribute("aria-current");
        }
      });

      productGallery.dataset.view = detailView ? "detail" : "front";
      galleryLabel.textContent = detailView ? "Detail view" : "Front view";
    });
  });

  const styleChoices = document.querySelectorAll("[data-style-choice]");
  const styleSuggestion = document.querySelector("#style-suggestion");

  if (styleSuggestion) {
    styleChoices.forEach((choice) => {
      choice.addEventListener("click", () => {
        const understated = choice.dataset.styleChoice === "understated";

        styleChoices.forEach((option) => {
          option.setAttribute("aria-pressed", String(option === choice));
        });

        styleSuggestion.textContent = understated
          ? "Keep it easy: pair the white tee with pieces you already enjoy wearing."
          : "Try the white tee with a color or pattern you already like.";

        styleSuggestion.hidden = false;
      });
    });
  }

  renderBag();
  renderOrderHistory();
})();
