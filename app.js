
// ==========================================
// WASHWISE LAUNDRY MANAGEMENT SYSTEM
// JAVASCRIPT
// ==========================================


// ==========================================
// 1. GET HTML ELEMENTS
// ==========================================

const orderForm = document.getElementById("orderForm");

const customerName = document.getElementById("customerName");
const phone = document.getElementById("phone");
const email = document.getElementById("email");
const service = document.getElementById("service");
const weight = document.getElementById("weight");
const pickupDate = document.getElementById("pickupDate");
const notes = document.getElementById("notes");

const totalPrice = document.getElementById("totalPrice");

const orderTable = document.getElementById("orderTable");

const searchOrder = document.getElementById("searchOrder");
const filterStatus = document.getElementById("filterStatus");

const confirmationDetails = document.getElementById("confirmationDetails");


// ==========================================
// 2. LOAD SAVED ORDERS
// ==========================================

let orders = JSON.parse(localStorage.getItem("washwiseOrders")) || [];

let editOrderId = null;


// ==========================================
// 3. SAVE ORDERS TO LOCAL STORAGE
// ==========================================

function saveOrders() {
    localStorage.setItem("washwiseOrders", JSON.stringify(orders));
}


// ==========================================
// 4. AUTOMATIC PRICE CALCULATION
// ==========================================

function calculatePrice() {

    const servicePrice = Number(service.value);
    const laundryWeight = Number(weight.value);

    const total = servicePrice * laundryWeight;

    totalPrice.textContent = "₱" + total.toFixed(2);

    return total;
}

service.addEventListener("change", calculatePrice);
weight.addEventListener("input", calculatePrice);


// ==========================================
// 5. GENERATE ORDER NUMBER
// ==========================================

function generateOrderNumber() {

    return "WS-" + Date.now().toString().slice(-8);

}


// ==========================================
// 6. SUBMIT LAUNDRY ORDER
// ==========================================

orderForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = customerName.value.trim();
    const contact = phone.value.trim();
    const customerEmail = email.value.trim();

    const selectedService = service.options[service.selectedIndex].text;

    const servicePrice = Number(service.value);
    const laundryWeight = Number(weight.value);

    const date = pickupDate.value;

    const total = calculatePrice();

    // VALIDATION

    if (
        name === "" ||
        contact === "" ||
        customerEmail === "" ||
        servicePrice <= 0 ||
        laundryWeight <= 0 ||
        date === ""
    ) {
        alert("Please complete all required fields.");
        return;
    }

    if (new Date(date + "T00:00:00") < new Date(new Date().toDateString())) {
        alert("Please select today or a future pickup date.");
        return;
    }

    if (!Number.isFinite(total) || total <= 0) {
        alert("Invalid order amount.");
        return;
    }

    // CREATE ORDER DATA

    if (editOrderId !== null) {

        const orderIndex = orders.findIndex(
            order => order.id === editOrderId
        );

        if (orderIndex !== -1) {

            orders[orderIndex] = {
                ...orders[orderIndex],
                name: name,
                phone: contact,
                email: customerEmail,
                service: selectedService,
                price: servicePrice,
                weight: laundryWeight,
                date: date,
                notes: notes.value,
                total: total
            };

            alert("Order updated successfully!");

        }

        editOrderId = null;

    } else {

        const newOrder = {

            id: generateOrderNumber(),

            name: name,
            phone: contact,
            email: customerEmail,

            service: selectedService,
            price: servicePrice,

            weight: laundryWeight,
            date: date,

            notes: notes.value,

            total: total,

            status: "Pending"

        };

        orders.push(newOrder);

        alert("Laundry order submitted successfully!");

        displayConfirmation(newOrder);

    }

    // SAVE AND DISPLAY

    saveOrders();

    displayOrders();

    updateDashboard();

    orderForm.reset();

    totalPrice.textContent = "₱0.00";

    editOrderId = null;

});


// ==========================================
// 7. DISPLAY ORDER CONFIRMATION
// ==========================================

function displayConfirmation(order) {

    confirmationDetails.innerHTML = `
        <h3>Order Successfully Submitted!</h3>

        <p><strong>Order Number:</strong> ${order.id}</p>

        <p><strong>Customer Name:</strong> ${escapeHTML(order.name)}</p>

        <p><strong>Contact Number:</strong> ${escapeHTML(order.phone)}</p>

        <p><strong>Email:</strong> ${escapeHTML(order.email)}</p>

        <p><strong>Service:</strong> ${escapeHTML(order.service)}</p>

        <p><strong>Weight:</strong> ${order.weight} kg</p>

        <p><strong>Pickup Date:</strong> ${order.date}</p>

        <p><strong>Total Amount:</strong> ₱${order.total.toFixed(2)}</p>

        <p><strong>Status:</strong> ${order.status}</p>

        <button onclick="window.print()">Print Receipt</button>
    `;

    document.getElementById("confirmation").scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================
// 8. DISPLAY ALL ORDERS
// ==========================================

function displayOrders() {

    orderTable.innerHTML = "";

    const searchValue = searchOrder.value.toLowerCase();

    const statusValue = filterStatus.value;

    const filteredOrders = orders.filter(order => {

        const matchesSearch =
            order.name.toLowerCase().includes(searchValue) ||
            order.id.toLowerCase().includes(searchValue);

        const matchesStatus =
            statusValue === "" || order.status === statusValue;

        return matchesSearch && matchesStatus;

    });

    if (filteredOrders.length === 0) {

        orderTable.innerHTML = `
            <tr>
                <td colspan="8">No laundry orders found.</td>
            </tr>
        `;

        return;

    }

    filteredOrders.forEach(order => {

        const row = document.createElement("tr");

        row.innerHTML = `

            <td>${order.id}</td>

            <td>${escapeHTML(order.name)}</td>

            <td>${escapeHTML(order.service)}</td>

            <td>${order.weight} kg</td>

            <td>₱${order.total.toFixed(2)}</td>

            <td>${order.date}</td>

            <td>
                <select onchange="updateStatus('${order.id}', this.value)">

                    <option value="Pending"
                        ${order.status === "Pending" ? "selected" : ""}>
                        Pending
                    </option>

                    <option value="Processing"
                        ${order.status === "Processing" ? "selected" : ""}>
                        Processing
                    </option>

                    <option value="Completed"
                        ${order.status === "Completed" ? "selected" : ""}>
                        Completed
                    </option>

                    <option value="Cancelled"
                        ${order.status === "Cancelled" ? "selected" : ""}>
                        Cancelled
                    </option>

                </select>
            </td>

            <td>
                <button onclick="editOrder('${order.id}')">
                    Edit
                </button>

                <button onclick="deleteOrder('${order.id}')">
                    Delete
                </button>
            </td>

        `;

        orderTable.appendChild(row);

    });

}


// ==========================================
// 9. UPDATE ORDER STATUS
// ==========================================

function updateStatus(id, newStatus) {

    const order = orders.find(order => order.id === id);

    if (!order) return;

    const allowedStatuses = [
        "Pending",
        "Processing",
        "Completed",
        "Cancelled"
    ];

    if (!allowedStatuses.includes(newStatus)) {
        alert("Invalid order status.");
        displayOrders();
        return;
    }

    order.status = newStatus;

    saveOrders();

    displayOrders();

    updateDashboard();

    alert("Order status updated successfully!");

}


// ==========================================
// 10. EDIT ORDER
// ==========================================

function editOrder(id) {

    const order = orders.find(order => order.id === id);

    if (!order) return;

    customerName.value = order.name;
    phone.value = order.phone;
    email.value = order.email;

    service.value = order.price;

    weight.value = order.weight;
    pickupDate.value = order.date;

    notes.value = order.notes || "";

    editOrderId = id;

    calculatePrice();

    document.getElementById("booking").scrollIntoView({
        behavior: "smooth"
    });

}


// ==========================================
// 11. DELETE ORDER
// ==========================================

function deleteOrder(id) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this order?"
    );

    if (!confirmDelete) return;

    orders = orders.filter(order => order.id !== id);

    saveOrders();

    displayOrders();

    updateDashboard();

    alert("Order deleted successfully!");

}


// ==========================================
// 12. SEARCH AND FILTER ORDERS
// ==========================================

searchOrder.addEventListener("input", displayOrders);

filterStatus.addEventListener("change", displayOrders);


// ==========================================
// 13. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateDashboard() {

    document.getElementById("totalOrders").textContent =
        orders.length;

    document.getElementById("pendingOrders").textContent =
        orders.filter(order => order.status === "Pending").length;

    document.getElementById("processingOrders").textContent =
        orders.filter(order => order.status === "Processing").length;

    document.getElementById("completedOrders").textContent =
        orders.filter(order => order.status === "Completed").length;

}


// ==========================================
// 14. ESCAPE CUSTOMER INPUT
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(character) {

        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];

    });

}


// ==========================================
// 15. INITIALIZE SYSTEM
// ==========================================

displayOrders();

updateDashboard();

calculatePrice();
