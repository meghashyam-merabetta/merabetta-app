# Family members, addresses and lab checkout

Onboarding collects personal details only. The API creates a Self family member with the customer's birthdate and gender. An address is requested later in Family & Addresses or checkout.

Saved family members and addresses are separate, account-owned API records. Members require a name, relationship, birthdate and gender; mobile is optional. Checkout supports selecting, adding and editing a member. All tests in one booking are for that person.

New addresses use LocationIQ search suggestions. Selecting a suggestion resolves the full address; users can tap the map or drag its pin, zoom, and enter house/flat number, apartment/building and landmark. The API saves city, state, PIN, the complete provider address and exact coordinates. Users can correct missing city/state/PIN. The original provider address remains in the location snapshot. Existing saved addresses can still be selected.

Lab checkout consists of four screens:

1. Selected tests and prices.
2. Saved family member selection or creation.
3. Saved/new/edited address, seven scrollable dates starting today in India, and that day's four collection windows.
4. Review of tests, member, address and collection date/time, followed by Create booking.

The confirmation shows a centered green checkmark and the saved booking details. The API checks slot expiry and the date range again when creating the booking. Changing the date clears the time selection. Geographic serviceability selection is removed; active lab and home collection requirements remain.

Bookings persist in the API and keep independent snapshots. Retrying the same request key does not create a second booking. Completing a lab booking removes only its purchased quantities from the Labs cart. Products retain their independent cart and dummy payment flow.

Setup and API details: [API/LAB-BOOKINGS.md](../../API/LAB-BOOKINGS.md). Configure LOCATIONIQ_API_KEY on the API server and apply migration 008-location-address.sql. The browser smoke test uses mocked LocationIQ responses; a live provider check needs a configured token.
