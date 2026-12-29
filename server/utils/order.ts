import { SortOrder } from '../types/sort';
import { asc, desc, type AnyColumn, type SQL } from 'drizzle-orm'

type OrderClause = {
	column: AnyColumn;
	order: SortOrder;
}

export const buildOrder = (clauses: OrderClause[]): SQL[] => {
	let orderClauses: SQL[] = [];

	for (const clause of clauses) {
		const { column, order } = clause;
		let orderClause: SQL;

		if (order === SortOrder.ASC) {
			orderClause = asc(column)
		} else if (order === SortOrder.DESC) {
			orderClause = desc(column)
		} else {
			throw new Error(`Invalid order value: ${order}`);
		}

		orderClauses.push(orderClause);
	}

	return orderClauses;
}
