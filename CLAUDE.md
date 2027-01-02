# Component reference
The raw ui component design of the components can be found on `../../ui-templates/tailwick` folders.

# Mismiscellaneous
- The app is in `Bahasa Indonesia` (default) and English. Never hardcode text: add it to both `i18n/locales/id.json` and `i18n/locales/en.json`, and use its key with `$t`/`t`
- API messages (zod schemas, `NotFoundError`, `ValidationError`, `httpError`) are keys too, they are translated when the API responds
- Commit, if the changes is way to big and affect multiple page on the side it should be chunked by stage.
- the `_iso` field automatically filled by `.. x 100` e.g `price * 100` from it's original value. it's mean to follow the banking iso format just in case currency redenomination for some countries

# Model Schema
- must be placed under `server/database/schema` folder
- filename uses plural name just like table name e.g `users.ts`, `customers.ts`
- Model attributes should use `camelCase`, while the field name should `snake_case`
```ts
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at")
```

# Component naming convention
The official Vue.js Style Guide outlines a clear hierarchy of component naming conventions designed to prevent errors, avoid HTML conflicts, and improve project readability
- For layout example Header, Sidebar or Footer usualy only have one per of this component the naming should be: `TheHeader.vue`, `TheFooter.vue` and `TheSidebar.vue`
- For components like button, card, table should be: `AppButton.vue`, `AppCard.vue` etc.

# Form Component Creation
All form related component must be stored in app/components/forms folder, naming convention will remain the same as other component.
Input Form Spec:
- The form component will include the label, so the label won't be sepate component
- Must include `errorMessage` option as optional props, if this option filled it will render the error message below the form and add the error class `!border-danger`
- Form inputs must only have 1 size which the medium variant.
- For input text must support input group prefix and append, use component slot
- Add `isRequired` option if it's true form label will be have asterisk `*` with red color.

# Table Component Creation Spec
- Has 2 child components `AppTableRow`, `AppTableCol`
- Has `search` emit event
- Has `order` emit event when user click on the each table head, this order event is optional when it is defined in the props
- Has options to have ability to select/check rows, it will returns selected row data.

# Query Data Pattern
- All database operation should be done under `./server/repositories` folder.
- All logic related to data query should be done under `./server/services` folder.

# Repository
- Must contains these methods as a base, in this example `Category` as the resource:
```ts
findByOrganizationIdAndId(organizationId: number, id:number)
findBy(field: string)
query(organizationId: number, query: CategoryQuery)
countQuery(organizationId: number, query: CategoryQuery)
create(organizationId: number, data: CategoryData)
update(organizationId: number, data: CategoryData)
softDelete(organizationId: number, id: number)
```
- Here how's you should define the resource query data, it starts with the name of the resource and then follow by `Query`, in this example how we define `CategoryQuery`:
```ts
export type CategorySearchable = {
    name?: string,
}

export type CategoryQuery = {
    search?: CategorySearchable,
    limit: number,
    offset: number
}
```
if the filterable exist we define the `CategoryFilterable` type and define what fields can be filtered just the the `Searchable`:
```ts
export type CategorySearchable = {
  name?: string,
}

export type CategoryFilterable = {
  name?: string
}

export type CategoryQuery = {
    search?: CategorySearchable,
    filter?: CategoryFilterable,
    limit: number,
    offset: number
}
```
Then the method `query()` must follow the `ResourceQuery` spec. the query builder must follow what's the search, filter, limit and the offet.

# Querying Style
Should use drizzle-orm prefer relational query style for simple query instead of sql like query, example:
```ts
const result = await db.query.users.findMany({
  with: {
    posts: true,
  },
});
```
You can use the sql like query when working on the much complex query for example dynamically apply query based on certain conditions.example:
```ts
	const conditions = query.filter ? Object.entries(query.filter).map(([column, value]) => eq(chartOfAccounts[column as keyof ChartOfAccount], value)) : []

	return await db.select().from(chartOfAccounts).where(
						and(
							eq(chartOfAccounts.user_id, userId),
							...conditions,
							ilike (
								chartOfAccounts.name, `%${query.search?.name || ''}%`
							)
						)
					)
```

# Resource
The resource is the terms for list, create, edit pages, these pages are meant to manage resource e.g `users`, `invoices`, `vendors` etc. Here the list specs for each page, by default create a full resource page meaning with the edit and create page along side it, otherwise it would be a simple resource meaning without the edit and create page, those action just trigger a modal:
  - General layout
    For each resource page must wrapped with this page layout with this spec:
      - Has main title this should be place outside main card
      - Has breadcrumb below the main title
      - The main card, this is where the main content take in place wether it's table, form etc.

  - General Behavior
    - querySchema must be places on the `server/schemas/{resource_name}.ts`
    - The search, filter, and pagination should watch for query parameter on the URL, so when user refresh the page the state should be preserved, and also when user share the URL to other user the state should be preserved as well.
    - On view, edit, and delete action, it should fetch the data from the database first before showing the modal or going to edit page, this is to make sure the data is up to date and not stale.
    - User `hashids` library when exposing the id to the frontend, so the id will be obfuscated and not easily guessable, this is to prevent user from guessing the id and access other user's data. But on the `repository` we still using the real id to query the database, so we need to decode the hashid first before querying the database.

  - List page:
    - Table
        Here where we can see list of the resource, here we have table to list data using the table component. It should support orderable when user click on the column title the order is defined on repository e.g `coa.repository.ts` there you can define what column can be sorted default is blank unless explicitly tell in the prompt.

        Each row must have the `action` column places on the very right for each row, the default action is view, edit, and delete other than that it should be wrapped into `more` action which list all the action other than 3. the action column should only contains icon only where user hover it then the tooltips will show up with the text above it and for the each more action items should have icon and the text each list.

        Actions:
          - View(eye icon)
            View the detailed record in the modal, the modal should show inforlist of the record.
          - Edit(pencil icon)
            It goes to edit page, or shows modal with prepopulated data based record we want to edit.
          - Delete(trash icon)
            Delete the record it should showing the confirmation modal first before deleting, and if on the model it contains `deleted_at` field it should be perform the soft delete instead of hard delete meaning deleting the record on the database.

    - Search
        Search bar can be place above the table inside card main content, place it on the right side. It should trigger the search with debounce 300ms

    - Create new action
        The create new button should be place on the card's title section, on the right side use primary small button as default and has icon plus on the left side and the call to action on the right. This button can be link to create resource page or just a modal showing the form the default is create resource page.

    - Filters
        Don't add filters unless specified, but if do here how's it should like:
          - Filters should be place inline with the search bar, with the search bar on the far right.
          - Each filters column contains label on the top and the filter input on the bottom.
          - No apply button on the filter, it should be imediately apply the filter on selected.

    - Pagination
      Pagination should be place below the table on the right side, default per page is 15 items.

  - Create page:
    Only create this page when resource full type otherwise don't create it. Inside the page should be use same layout as list page just inside the card is now the form instead of table. The validation schema should be placed on `server/schemas/{resource_name}.ts`

    At the bottom has 3 button aligned to the right, in this order from left to right: `Kembali`, `Simpan & buat baru`, `Simpan`
    - Kembali:
        Go back to list page
    - Simpan & buat baru:
        Save data, show success notification and clear the form
    - Simpan:
      Save data, go to list page, show success notification

  - Edit page:
    it's quite same thing as create page just the form data already been populated

# Testing
All services must covered by e2e test, you can see on `./test/e2e/user.service.test.ts` for example, the test must cover the happy path and
the unhappy path, for example if the user input invalid data or the data not found in the database.
You may also write the test on the e2e using playwright, only do this when explicitly tell in the prompt as this is quite time consuming or I needs to test certain flow
