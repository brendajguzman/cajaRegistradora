// Precio del artículo (usa let para que las pruebas puedan reasignarlo)
let price = 19.5;

// Efectivo disponible en la caja registradora (arreglo 2D)
let cid = [
  ["PENNY", 1.01],
  ["NICKEL", 2.05],
  ["DIME", 3.1],
  ["QUARTER", 4.25],
  ["ONE", 90],
  ["FIVE", 55],
  ["TEN", 20],
  ["TWENTY", 60],
  ["ONE HUNDRED", 100],
];

// Denominaciones ordenadas de mayor a menor, en centavos, para evitar
// errores de precisión con números de punto flotante.
const DENOMINATIONS = [
  { name: "ONE HUNDRED", value: 10000 },
  { name: "TWENTY", value: 2000 },
  { name: "TEN", value: 1000 },
  { name: "FIVE", value: 500 },
  { name: "ONE", value: 100 },
  { name: "QUARTER", value: 25 },
  { name: "DIME", value: 10 },
  { name: "NICKEL", value: 5 },
  { name: "PENNY", value: 1 },
];

const priceDisplay = document.getElementById("price-display");
const cashInput = document.getElementById("cash");
const purchaseBtn = document.getElementById("purchase-btn");
const changeDueDisplay = document.getElementById("change-due");
const cidList = document.getElementById("cid-list");

// Convierte dólares a centavos evitando errores de redondeo.
function toCents(dollars) {
  return Math.round(dollars * 100);
}

// Convierte centavos a un string de dinero sin ceros innecesarios.
// Ej: 6000 -> "$60", 50 -> "$0.5", 4 -> "$0.04"
function formatMoney(cents) {
  let str = (cents / 100).toFixed(2); // "60.00", "0.50", "0.04"
  str = str.replace(/0+$/, ""); // "60.", "0.5", "0.04"
  str = str.replace(/\.$/, ""); // "60", "0.5", "0.04"
  return "$" + str;
}

// Renderiza el efectivo actual en la caja (CID) en la interfaz.
function renderCid() {
  cidList.innerHTML = "";
  cid.forEach(([name, amount]) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${name}</span><span>$${Number(amount).toFixed(2)}</span>`;
    cidList.appendChild(li);
  });
}

// Actualiza el precio mostrado.
function renderPrice() {
  priceDisplay.textContent = "$" + Number(price).toFixed(2);
}

// Calcula el cambio a entregar. Devuelve { status, change } donde:
// status es "INSUFFICIENT_FUNDS", "CLOSED" u "OPEN"
// change es un arreglo [ [nombre, centavos], ... ] con lo que se debe entregar.
function calculateChange(changeDueCents, cidCents) {
  const totalCidCents = cidCents.reduce((sum, [, amount]) => sum + amount, 0);

  if (totalCidCents < changeDueCents) {
    return { status: "INSUFFICIENT_FUNDS", change: [] };
  }

  if (totalCidCents === changeDueCents) {
    // Se entrega todo el efectivo disponible (que ya está de mayor a menor)
    const change = cidCents.filter(([, amount]) => amount > 0);
    return { status: "CLOSED", change };
  }

  // Estado OPEN: ir denominación por denominación, de mayor a menor.
  let remaining = changeDueCents;
  const change = [];
  const availableMap = new Map(cidCents.map(([name, amount]) => [name, amount]));

  for (const denom of DENOMINATIONS) {
    const available = availableMap.get(denom.name) || 0;
    if (available <= 0 || remaining <= 0) continue;

    // Cuántas unidades de esta denominación se necesitan y cuántas hay.
    const unitsNeeded = Math.floor(remaining / denom.value);
    const unitsAvailable = Math.floor(available / denom.value);
    const unitsToUse = Math.min(unitsNeeded, unitsAvailable);

    if (unitsToUse > 0) {
      const amountUsed = unitsToUse * denom.value;
      change.push([denom.name, amountUsed]);
      remaining -= amountUsed;
    }
  }

  if (remaining > 0) {
    return { status: "INSUFFICIENT_FUNDS", change: [] };
  }

  return { status: "OPEN", change };
}

// Formatea el resultado final como texto para #change-due
function formatResult(status, change) {
  if (status === "INSUFFICIENT_FUNDS") {
    return "Status: INSUFFICIENT_FUNDS";
  }

  const parts = change
    .filter(([, amount]) => amount > 0)
    .map(([name, amount]) => `${name}: ${formatMoney(amount)}`);

  return `Status: ${status} ${parts.join(" ")}`.trim();
}

function handlePurchase() {
  const cashValue = parseFloat(cashInput.value);
  const cash = isNaN(cashValue) ? 0 : cashValue;

  if (cash < price) {
    alert("Customer does not have enough money to purchase the item");
    return;
  }

  if (cash === price) {
    changeDueDisplay.textContent = "No change due - customer paid with exact cash";
    return;
  }

  const changeDueCents = toCents(cash) - toCents(price);
  const cidCents = cid.map(([name, amount]) => [name, toCents(amount)]);

  const { status, change } = calculateChange(changeDueCents, cidCents);
  changeDueDisplay.textContent = formatResult(status, change);

  // Si la venta se completó (OPEN o CLOSED), actualizamos el cajón (cid).
  if (status !== "INSUFFICIENT_FUNDS") {
    const usedMap = new Map(change);
    cid = cid.map(([name, amount]) => {
      const usedCents = usedMap.get(name) || 0;
      const newAmountCents = toCents(amount) - usedCents;
      return [name, newAmountCents / 100];
    });
    renderCid();
  }
}

purchaseBtn.addEventListener("click", handlePurchase);

renderPrice();
renderCid();