### Task A — Discover the Booking entity

1. **Entity-set and entity-type name:**
   - **Entity set:** `Bookings`
   - **Entity type:** `TravelService.Bookings`

2. **Technical key name and OData type:**
   - **Key property:** `ID`
   - **OData type:** `Edm.Guid` (`Nullable="false"`, with `Core.ComputedDefaultValue="true"`)

3. **Scalar properties and their OData types (including amount and textual business identifier):**
   - `bookingNo` (`Edm.String`, `MaxLength="15"`, `Nullable="false"`) — textual business identifier (booking number)
   - `amount` (`Edm.Decimal`, `Precision="13"`, `Scale="2"`) — booking amount
   - `passenger` (`Edm.String`, `MaxLength="100"`, `Nullable="false"`)
   - `serviceType` (`Edm.String`, `MaxLength="24"`, `Nullable="false"`)
   - `provider` (`Edm.String`, `MaxLength="100"`)
   - `currency` (`Edm.String`, `MaxLength="3"`, `DefaultValue="EUR"`)
   - `status` (`Edm.String`, `MaxLength="20"`, `DefaultValue="Reserved"`)

4. **Property used to associate a booking with its parent Travel:**
   - **Foreign-key property:** `travel_ID` (`Edm.Guid`), linked to `Travels.ID` via `<ReferentialConstraint Property="travel_ID" ReferencedProperty="ID"/>` (not `travelNumber`).

5. **Navigation property that retrieves the related Travel:**
   - **Navigation property:** `travel` (`Type="TravelService.Travels"`, `Partner="bookings"`)

6. **Whether that navigation property represents one Travel or a collection of Travels:**
   - It represents **one** `Travel` entity (`Type="TravelService.Travels"`, not a `Collection(...)`).

7. **Whether the service documentation describes `Bookings` as read-only or writable:**
   - **Writable (read/write):** Both the service documentation and `$metadata` treat `Bookings` as writable (unlike `Customers` and `Agencies`, `Bookings` has no `Capabilities.InsertRestrictions`, `UpdateRestrictions`, or `DeleteRestrictions` set to `false`; only `ID` carries `Core.ComputedDefaultValue="true"`).

8. **Difference between the booking's human-readable number and its technical key:**
   - **`bookingNo` (`Edm.String`, max length 15):** The human-readable business identifier used in operations, support, and search/filtering by booking number.
   - **`ID` (`Edm.Guid`):** The system-generated technical primary key (`Core.ComputedDefaultValue="true"`) used to uniquely identify the entity in the database, OData entity keys, and foreign-key relationships (`travel_ID` on `Bookings` points to `Travels.ID`).

### Relationship Map

```text
[Bookings] ──── travel ────► [Travels]
```

## Task B — Query Collection & Observations

### B1. Establish the data

#### Q1 — Baseline list

> _Task:_ Retrieve all bookings. Identify the JSON property that contains the array of records.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings`
- **Array property:** `value`
- **Observation / notes:**

#### Q2 — Small preview

> _Task:_ Retrieve at most five bookings. Compare the returned record count with Q1.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$top=5`
- **Returned count vs. Q1:** 5
- **Observation / notes:** $top= limits amount

#### Q3 — Compact table fields

> _Task:_ Retrieve only the properties needed by a booking table: booking number, passenger, service type, provider, amount and status. Explain what happens to other ordinary fields.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$select=bookingNo,passenger,serviceType,provider,amount,status`
- **What happens to other ordinary fields:** The Server is not passing the fields.

---

### B2. Ask useful business questions

#### Q4 — Hotel reservations

> _Task:_ Retrieve bookings whose service type is Hotel. Use `$filter`, not client-side JavaScript filtering.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$filter=serviceType eq 'Hotel'`
- **Observation / notes:** filter with eq for equal

#### Q5 — High-value bookings

> _Task:_ Retrieve bookings with an amount greater than or equal to 200. The amount is numeric, so do not put it inside string quotes.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$filter=amount ge 200`
- **Observation / notes:** filter with ge for greater equal

#### Q6 — Highest amounts first

> _Task:_ Return bookings ordered by amount descending. The team should be able to see the largest booking amounts at the top.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$orderby=amount desc`
- **Observation / notes:** desc for descending

#### Q7 — First page and second page

> _Task:_ Build two separate requests that return five bookings at a time, sorted by booking number ascending. The second page should skip the first five. Explain why adding an explicit sort is useful for paging.

- **Page 1 request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$top=5&$orderby=bookingNo asc`
- **Page 2 request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$top=5&$skip=5&$orderby=bookingNo asc`
- **Why explicit sorting is useful for paging:** To make sure that the order is the same

#### Q8 — Count the Hotel reservations

> _Task:_ Request the Hotel bookings with `$count=true` and a visible page size of at most three. Report the `@odata.count` and `value.length` from the response and explain why those figures can differ.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$filter=serviceType eq 'Hotel'&$count=true&$top=3`
- **`@odata.count`:** 12
- **`value.length`:** 3
- **Why `@odata.count` and `value.length` can differ:** odata.count = All valid bookings value.length = Only 3 Because of top 3

---

### B3. Understand relationships

#### Q9 — Booking plus related Travel

> _Task:_ Use `$expand` to return a Booking together with its associated Travel. Include a small `$top` limit so the response is easy to inspect. In your report, record a booking number and the destination of its expanded Travel.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$expand=travel&$top=3`
- **Booking number (`bookingNo`):** BK-2004
- **Expanded Travel destination (`destination`):** Madrid

#### Q10 — Operations dashboard request

> _Task:_ Construct one query combining all these requirements:
>
> - Include Hotel bookings only.
> - Return the booking number, passenger, service type, amount and status.
> - Order by amount descending.
> - Return at most four bookings.
>
> Explain which part of the URL implements each requirement.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$filter=serviceType eq 'Hotel'&$select=bookingNo,passenger,serviceType,amount,status&$orderby=amount desc&$top=4`
- **URL parts breakdown:**
  - Hotel bookings only: $filter=serviceType eq 'Hotel'
  - Selected fields (`bookingNo`, `passenger`, `serviceType`, `amount`, `status`): $select=bookingNo,passenger,serviceType,amount,status
  - Order by amount descending: $orderby=amount desc
  - At most four bookings: $top=4

---

### B4. Interpret an empty response and an error

#### Q11 — No matches

> _Task:_ Request bookings whose service type is an invented value such as `Spacecraft`. Explain why an empty `value` array can still be an HTTP success.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$filter=serviceType eq 'Spacecraft'`
- **Why an empty `value` array can still be an HTTP success:** It is a valid request but there are no matching bookings

#### Q12 — Incorrect field

> _Task:_ Intentionally request an unknown property in `$select`. Record the HTTP status and explain how you recognized the cause. Correct the query afterward, but keep the failed-query example in the `.http` file with a comment indicating that it is deliberately invalid.

- **Invalid request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$select=name`
- **Corrected request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings?$select=passenger`
- **HTTP status code:** 400
- **How the cause was recognized:** In the Error Message: Property \"name\" does not exist in \"TravelService.Bookings\"

## Task C — Read a Record by Key

> _Task:_ Choose one existing booking from Q1. Create a `GET` request to read that specific record using its UUID key in the URL, following the service's entity-key convention. Do not confuse `bookingNo` with the `ID` used in the URL.

- **Request:** `GET https://fiori-training.codingwithhelder.com/odata/v4/travel/Bookings('27beb7f8-78c6-49b0-ae7f-0d7bb3374b32')`
- **Booking number (`bookingNo`):** BK-2004
- **Booking ID (`ID` UUID):** 27beb7f8-78c6-49b0-ae7f-0d7bb3374b32
- **Passenger (`passenger`):** Bruno Costa
- **Service type (`serviceType`):** Flight
- **Response shape (single object vs. `value` array):** Single Object

---

## Task D — Operations-Facing Explanation

1. **What does OData give us beyond a hard-coded JSON file?**
   - Unlike a static JSON file, OData provides a formal service contract (`$metadata`) with exact types, keys, and relationships, plus query options (`$filter`, `$select`, `$orderby`, `$top`, `$skip`, `$count`, `$expand`) to query live backend data dynamically instead of loading everything manually.

2. **Why should a frontend developer read `$metadata` before writing bindings?**
   - To make sure which entities, properties, and data types actually exist, how they relate to one another (keys, foreign keys, and navigation properties), and whether an entity or field is writable or read-only before building UI bindings or requests.

3. **Which query option reduces the number of fields and which reduces the number of records?**
   - **Reduces number of fields:** `$select` (only returns the specified properties).
   - **Reduces number of records:** `$top` (limits how many records are returned; `$filter` also narrows down which records match).

4. **How can the frontend request a booking's `destination` even though `destination` belongs to the `Travel` entity?**
   - By using `$expand=travel` (optionally with `$select=destination` inside `$expand`), because `$metadata` defines the `travel` navigation property linking `Bookings` to `Travels` so the related travel data can be retrieved in the same request.

5. **Why is it safer to filter, sort and limit records at the service instead of always downloading every record?**
   - Large datasets can cause noticeable delays for the user, high network/memory load on the client, and unnecessary data transfer; servers are typically better equipped to query, sort, and slice data efficiently and avoid exposing more records than needed.

6. **What is the difference between HTTP `GET`, `POST`, `PATCH` and `DELETE`?**
   - `GET`: Retrieves/reads data without modifying backend state.
   - `POST`: Creates a new record (and in OData can also invoke actions).
   - `PATCH`: Partially updates an existing record (modifying only the specified fields).
   - `DELETE`: Removes an existing record.

7. **Why is today a read-only discovery task, even though the service supports writes to `Bookings`?**
   - Because the goal today is safely exploring the data model and `GET` queries without altering backend state—avoiding accidental data corruption or messy test data in a shared training environment before covering write workflows.

8. **What will be different when a SAPUI5 OData V4 model sends these requests in Lesson 10?**
   - Instead of crafting raw URLs and inspecting JSON responses manually, the SAPUI5 OData V4 model generates and sends the requests automatically based on UI bindings (such as table columns, filters, sorters, and expands), caches entities on the client, handles paging/updates through the model, and binds the data directly to UI controls for display and further processing.
