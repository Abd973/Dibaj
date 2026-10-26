package com.dibaj.store.orders;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {

	/** Newest orders first, as shown in the admin dashboard. */
	List<Order> findAllByOrderByCreatedAtDesc();
}
