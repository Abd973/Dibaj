package com.dibaj.store.cities;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

/**
 * Seller-side management of delivery cities (مراكز ومدن).
 *
 * Every route sits under {@code /api/admin/**}, which SecurityConfig requires an
 * authenticated admin session for — hiding the dashboard tab is not the boundary.
 */
@RestController
@RequestMapping("/api/admin/cities")
@RequiredArgsConstructor
public class AdminCityController {

	private final CityService cityService;

	/** Hidden cities are included so the seller can bring them back. */
	@GetMapping
	public List<CityResponse> list(@RequestParam String governorate) {
		return cityService.listAll(governorate).stream()
			.map(CityResponse::from)
			.toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public CityResponse create(@Valid @RequestBody CityWriteRequest request) {
		return CityResponse.from(cityService.create(request.governorate(), request.name()));
	}

	/** Renames and/or shows/hides a city. Its governorate is fixed — moving one is a delete plus an add. */
	@PutMapping("/{id}")
	public CityResponse update(@PathVariable long id, @Valid @RequestBody CityUpdateRequest request) {
		return CityResponse.from(cityService.update(id, request.name(), request.isEnabled()));
	}

	@PutMapping("/{id}/move")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void move(@PathVariable long id, @Valid @RequestBody MoveRequest request) {
		cityService.move(id, request.direction());
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable long id) {
		cityService.delete(id);
	}

	public record CityWriteRequest(
		@NotBlank @Size(max = 100) String governorate,
		@NotBlank @Size(max = 120) String name
	) {}

	public record CityUpdateRequest(
		@NotBlank @Size(max = 120) String name,
		boolean isEnabled
	) {}

	public record MoveRequest(@NotBlank String direction) {}

	public record CityResponse(Long id, String governorate, String name, int sortOrder, boolean isEnabled) {

		static CityResponse from(City city) {
			return new CityResponse(
				city.getId(),
				city.getGovernorate(),
				city.getName(),
				city.getSortOrder(),
				city.isEnabled());
		}
	}
}
