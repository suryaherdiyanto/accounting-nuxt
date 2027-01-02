import { defineRelations } from "drizzle-orm";
import * as schema from "./schema"

export const relations = defineRelations(schema, (r) => ({
    // Define your relations here
    products: {
        // The image, optional
        file: r.one.fileManagers({
            from: r.products.filemanagerId,
            to: r.fileManagers.id,
        }),
        categories: r.many.category({
            from: r.products.id.through(r.categoriesProducts.productId),
            to: r.category.id.through(r.categoriesProducts.categoryId)
        })
    },
    organizations: {
        currency: r.one.currencies({
            from: r.organizations.currencyId,
            to: r.currencies.id,
        }),
        country: r.one.countries({
            from: r.organizations.countryId,
            to: r.countries.id,
        })
    }
}))