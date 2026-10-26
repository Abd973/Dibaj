package com.dibaj.store.orders;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.BatchSize;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A placed order. Money columns are order-time values recalculated on the server:
 * later product, shipping-rate or promotion edits must not change them.
 */
@Entity
@Table(name = "orders")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Order {

	public static final String STATUS_NEW = "NEW";

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "order_reference", nullable = false, length = 24, unique = true)
	private String orderReference;

	@Column(name = "customer_name", nullable = false, length = 200)
	private String customerName;

	@Column(name = "customer_phone", nullable = false, length = 20)
	private String customerPhone;

	@Column(name = "customer_phone_alt", length = 20)
	private String customerPhoneAlt;

	@Column(nullable = false, length = 100)
	private String governorate;

	@Column(nullable = false, length = 120)
	private String city;

	@Column(name = "delivery_address", nullable = false, columnDefinition = "text")
	private String deliveryAddress;

	@Column(columnDefinition = "text")
	private String notes;

	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal subtotal;

	@Column(name = "shipping_fee", nullable = false, precision = 10, scale = 2)
	private BigDecimal shippingFee;

	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal total;

	@Column(nullable = false, length = 20)
	private String status;

	@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
	@BatchSize(size = 50)
	@Builder.Default
	private List<OrderItem> items = new ArrayList<>();

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	/** Keeps both sides of the association consistent before the insert. */
	public void addItem(OrderItem item) {
		items.add(item);
		item.setOrder(this);
	}

	@PrePersist
	void onCreate() {
		Instant now = Instant.now();
		createdAt = now;
		updatedAt = now;
		if (status == null) {
			status = STATUS_NEW;
		}
	}

	@PreUpdate
	void onUpdate() {
		updatedAt = Instant.now();
	}
}
