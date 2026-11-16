# Scarf Store — Project Requirements

## 1. Project Overview

Build a custom-coded e-commerce website for selling scarves in Egypt.

Customers will access the website through a Facebook advertisement, browse the available scarves, select products and quantities, enter their delivery information, and submit an order.

The seller will manage orders, products, and shipping prices through a private admin dashboard.

The website must be developed from scratch rather than using a ready-made e-commerce platform or store builder.

### Main objectives

- Provide a simple, mobile-friendly shopping experience.
- Allow customers to order multiple scarves in a single order.
- Store orders and business settings in a database.
- Allow the seller to manage orders, products, and shipping fees without modifying code.
- Keep the initial implementation simple and maintainable.

## 2. Agreed Technology Stack

### Frontend
- HTML
- CSS
- Vanilla JavaScript
- Responsive, mobile-first design

### Backend
- Node.js
- Express.js
- REST API

### Database
- PostgreSQL

### General approach
Use JavaScript for both frontend and backend to keep the initial stack straightforward.

A frontend framework is not required for the first version.

## 3. User Types

### 3.1 Customer

Customers must be able to:

- Browse available scarves.
- View product images, descriptions, and prices.
- Select available models, colors, or other product options, if applicable.
- Add multiple products to one cart.
- Adjust quantities and remove products from the cart.
- Enter their contact and delivery information.
- Select an Egyptian governorate.
- See the applicable shipping fee.
- See the final order total before submitting.
- Submit their order.
- Receive an on-screen order confirmation.

Customers do not need to create an account.

### 3.2 Seller / Admin

The seller must be able to:

- Log in to a private admin dashboard.
- View all submitted orders.
- Open an order to see its complete details.
- Search or filter orders.
- Update order statuses.
- Manage scarf products.
- Manage product options if needed.
- Add or update shipping fees for Egyptian governorates.
- Enable or disable delivery to specific governorates.
- Copy customer and delivery information for manual entry into the shipping company's system.

The initial version needs only one admin account.

## 4. Customer Shopping Flow

1. The customer clicks the **Order Now** button in a Facebook advertisement.
2. The customer opens the store or a specific product page.
3. The customer selects the desired scarf and available options.
4. The customer adds one or more items to the cart.
5. The customer reviews the cart and quantities.
6. The customer enters the required contact and delivery information.
7. The customer selects their governorate.
8. The website displays the applicable shipping fee and final total.
9. The customer submits the order.
10. The backend validates the order, recalculates the prices and shipping fee, and saves the order in PostgreSQL.
11. The customer sees a confirmation message and order reference.
12. The seller opens the admin dashboard and processes the order.

## 5. Product Management

The store sells scarves, but it must support multiple products rather than a single hard-coded product.

Each product should support:

- Product name.
- Description.
- Price in Egyptian pounds (EGP).
- Product images.
- Active or inactive status.
- Optional model/color variants.

The seller must be able to add, edit, and deactivate products through the dashboard.

### Multiple products per order

A customer may order multiple scarves, including different models or colors, in one order.

The cart must support:
- Multiple products.
- Different variants of the same product, when applicable.
- Different quantities for each cart item.
- Removing or updating individual items.

Inventory tracking has not yet been confirmed as a requirement.

## 6. Shopping Cart and Pricing

The cart must display:

- Product name.
- Selected model/color, if applicable.
- Unit price.
- Quantity.
- Item subtotal.
- Total product subtotal.
- Shipping fee.
- Final order total.

The calculation is:

**Final total = Product subtotal + Shipping fee**

All prices will be in EGP.

### Pricing security

The backend must calculate the final order total using prices stored in the database.

It must never trust prices or shipping fees sent by the browser.

When an order is created, the system must preserve snapshots of:
- Product names.
- Selected variants.
- Unit prices.
- Quantities.
- Shipping fee.
- Final total.

Changing a product price or shipping fee later must not change previously submitted orders.

## 7. Checkout and Customer Information

The checkout form must collect at least:

- Customer name.
- Phone number.
- Egyptian governorate.
- Detailed delivery address.

Additional fields may be added if required by the shipping company.

The exact required fields must be confirmed before finalizing the checkout form.

## 8. Governorate-Based Shipping Fees

Each supported Egyptian governorate has a shipping fee.

The seller obtains these fees from their shipping company and manually enters or updates them through the admin dashboard.

### Required behavior

- The customer selects a governorate during checkout.
- The website retrieves and displays the corresponding shipping fee.
- The shipping fee is included in the final total.
- The backend validates the selected governorate and recalculates the fee when the order is submitted.
- The seller can update shipping fees without editing code.
- The seller can disable delivery to a governorate.
- Customers cannot submit an order to a disabled or unsupported destination.

### Important rule

Shipping fees are stored in the database.

If the seller changes a shipping fee, the change applies to future orders only. Existing orders retain the shipping fee recorded when they were created.

## 9. Shipping Company Workflow

There will be **no direct integration with the shipping company's API** in the initial version.

The seller will manually enter customer and order details into the shipping company's system.

The admin dashboard should display the necessary information clearly and may include a button to copy the delivery details to the clipboard.

## 10. Order Management

Every order must have:

- A unique order reference.
- Creation date and time.
- Customer name.
- Customer phone number.
- Governorate.
- Detailed delivery address.
- Ordered products and selected variants.
- Quantity for each item.
- Product-price snapshots.
- Product subtotal.
- Shipping fee.
- Final total.
- Order status.

### Order statuses

The order statuses are:

- `NEW` — Order received.
- `CONTACTING` — Seller is contacting the customer to confirm.
- `CONFIRMED` — Seller confirmed the order.
- `RECEIVED` — Customer received the order.
- `REJECTED` — Customer rejected the order after inspection.
- `NO_SHOW` — Courier could not meet the customer.

The seller must be able to update the status from the dashboard.

The order details must remain historically accurate even if products or shipping fees change later.

## 11. Admin Authentication and Security

The admin dashboard must require authentication.

### Requirements

- One admin account is sufficient for the first version.
- Admin pages and admin API endpoints must be protected on the backend.
- The admin password must never be stored in frontend JavaScript.
- Passwords must be stored as secure hashes, not plaintext.
- Database credentials and other secrets must be stored in environment variables or an appropriate secret manager.
- The application must validate incoming data.
- Production deployment must use HTTPS and appropriate secure cookie/session settings.
- Unauthenticated users must not be able to access order management, product management, or shipping settings.

## 12. Admin Dashboard Features

### 12.1 Orders

The seller can:

- View all orders, newest first.
- View complete order details.
- Search or filter orders.
- Change order statuses.
- Copy delivery information for the shipping company.

### 12.2 Products

The seller can:

- Add a scarf product.
- Edit product details and price.
- Manage product images.
- Activate or deactivate products.
- Manage variants if required.

### 12.3 Shipping settings

The seller can:

- View supported Egyptian governorates.
- Enter a shipping fee for each governorate.
- Edit existing fees.
- Enable or disable delivery to a governorate.
- Save these settings in PostgreSQL.

The shipping settings must be manageable entirely through the dashboard.

## 13. Database Requirements

PostgreSQL will store products, orders, order items, shipping fees, and admin authentication information.

A possible initial schema includes:

### `admin_users`
- `id`
- `username` or `email`
- `password_hash`
- `created_at`

### `products`
- `id`
- `name`
- `description`
- `price`
- `image_url` or related image records
- `is_active`
- `created_at`
- `updated_at`

### `product_variants` — if needed
- `id`
- `product_id`
- Variant name or option values, such as color or model.

### `shipping_rates`
- `id`
- `governorate`
- `fee`
- `is_enabled`
- `updated_at`

### `orders`
- `id`
- `order_reference`
- `customer_name`
- `customer_phone`
- `governorate`
- `delivery_address`
- `product_subtotal`
- `shipping_fee`
- `final_total`
- `status`
- `created_at`
- `updated_at`

### `order_items`
- `id`
- `order_id`
- Optional `product_id` reference.
- Product name snapshot.
- Variant/options snapshot.
- Unit-price snapshot.
- Quantity.
- Item subtotal.

The final schema should be based on the confirmed product and checkout requirements.

Use appropriate database constraints and transactions to ensure an order and its items are saved consistently.

Use suitable decimal-safe database types for currency rather than floating-point types.

## 14. Initial API Structure

The exact routes can be adjusted during implementation.

### Public endpoints

- `GET /api/products` — List active products.
- `GET /api/products/:id` — Retrieve product details.
- `GET /api/shipping-rates` — Retrieve enabled governorates and shipping fees.
- `POST /api/orders` — Validate and create an order.

### Admin authentication

- `POST /api/admin/login`
- `POST /api/admin/logout`
- `GET /api/admin/session`

### Admin orders

- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `PATCH /api/admin/orders/:id/status`

### Admin products

- `POST /api/admin/products`
- `PATCH /api/admin/products/:id`

Additional endpoints may be introduced for creating, editing, or deactivating products and managing variants.

### Admin shipping rates

- `GET /api/admin/shipping-rates`
- `PUT /api/admin/shipping-rates/:id`

Every admin endpoint must verify authentication on the backend.

## 15. Validation and Error Handling

The backend must:

- Validate required checkout fields.
- Validate phone numbers using reasonable Egyptian phone-number rules.
- Validate quantities as positive integers.
- Reject invalid products or variants.
- Reject inactive products.
- Reject unsupported or disabled governorates.
- Recalculate prices and totals from database values.
- Use a database transaction when creating an order and its items.
- Return understandable error messages.
- Avoid exposing internal errors, stack traces, credentials, or sensitive information.
- Prevent incomplete orders from being saved if order creation fails.

Basic protection against repeated order submissions and abusive requests should be included.

## 16. Notifications and Payments

### Notifications

The initial version will **not** send automatic notifications through:

- WhatsApp.
- Telegram.
- Email.

The seller will check the admin dashboard to see new orders.

### Payments

Online payment integration is not included in the initial scope.

The payment method should be confirmed with the seller. Cash on delivery is a possible approach, but it has not yet been finalized as an explicit requirement.

## 17. Deployment Requirements

The application will require:

- A host that supports Node.js.
- A persistent PostgreSQL database.
- Environment variables for configuration and secrets.
- HTTPS for production.
- Database backups.
- A deployment setup that does not lose orders when the application restarts.

Before launch, verify the hosting provider's pricing, storage persistence, sleep behavior, and request limits. A free development plan may not be reliable enough for traffic generated by paid advertisements.

The live website must be tested on mobile before the Facebook ad is launched.

## 18. Acceptance Criteria

The initial version is ready when:

- A customer can open the website from a Facebook advertisement.
- Products are loaded from the database.
- Customers can add multiple scarves to one order.
- Customers can change quantities and remove cart items.
- Customers can select an enabled Egyptian governorate.
- The correct shipping fee is displayed.
- The final total is calculated correctly.
- Customers can submit their delivery details.
- The backend recalculates all prices and shipping fees.
- Orders and order items are saved persistently.
- Customers see an order confirmation after successful submission.
- The seller can log in to the admin dashboard.
- The seller can view orders and update statuses.
- The seller can manage products.
- The seller can manage shipping fees and delivery availability.
- Old orders retain their original prices and shipping fees.
- The seller can copy delivery information for manual shipping-company entry.
- Admin endpoints are protected.
- Passwords and secrets are not exposed.
- The deployed website uses persistent storage and HTTPS.

## 19. Implementation Plan

Build the application in small, testable stages:

1. Confirm remaining business decisions.
2. Initialize the Node.js and Express project.
3. Configure environment variables and the database connection.
4. Design the PostgreSQL schema and add sample products and shipping rates.
5. Implement public product and shipping APIs.
6. Build the responsive storefront.
7. Implement the multi-item cart.
8. Implement checkout and secure order creation.
9. Add admin authentication.
10. Build order management.
11. Build product management.
12. Build shipping-rate management.
13. Test validation, price calculations, authorization, and error cases.
14. Deploy with persistent storage and HTTPS.
15. Test the complete order workflow before launching paid ads.

## 20. Instructions for AI Coding Agents

When working on this project:

1. Read this requirements document before making changes.
2. Treat the agreed requirements as the source of truth.
3. Do not silently invent business rules when important details are unclear.
4. Ask concise questions about decisions that materially affect the implementation.
5. Work incrementally rather than generating the entire application without verification.
6. Inspect the existing repository before creating or replacing files.
7. Prefer simple, maintainable code.
8. Never trust prices, totals, or shipping fees supplied by the browser.
9. Protect every admin API endpoint on the backend.
10. Never commit passwords, credentials, or secrets.
11. Do not claim a feature is implemented or tested unless it actually is.
12. After each meaningful change, explain what changed, how to run it, what was tested, and what remains incomplete.
13. Add tests for important business rules, especially order totals, shipping fees, historical price snapshots, and admin authorization.
14. Update this document when a material requirement changes.

## 21. Decisions Still to Confirm

These details remain open and should be confirmed before implementing the related features:

1. **Product variants:** Which models and colors are available, and how should customers choose them?
2. **Inventory:** Should the application track stock quantities or only product availability?
3. **Checkout fields:** What exact customer information does the shipping company require?
4. **Governorates:** Should all Egyptian governorates be available, or only selected destinations?
5. **Order confirmation:** Is an on-screen confirmation and order reference sufficient?
6. **Product images:** Will the seller upload images through the dashboard or use image URLs?
7. **Cancellation:** Should customers be able to cancel orders, or should only the seller do so?
8. **Payment method:** Confirm whether all orders will use cash on delivery.
9. **Store branding:** Confirm the store name, logo, and preferred design, if any.

## 22. Agreed Decisions Summary

- The store sells scarves.
- The website will be custom-coded from scratch.
- Customers can order multiple scarves in one order.
- The proposed stack is HTML, CSS, vanilla JavaScript, Node.js, Express, and PostgreSQL.
- Orders will be stored in a database.
- The seller will use a private admin dashboard.
- The dashboard will manage orders, products, and shipping fees.
- Shipping fees will be configured manually for supported Egyptian governorates.
- The seller will manually transfer shipment details into the shipping company's system.
- There will be no direct shipping-company API integration in the first version.
- There will be no automatic WhatsApp, Telegram, or email notifications in the first version.
- One protected admin account is enough for the MVP.
- Online payments are outside the initial scope.
