export const LOW_STOCK_THRESHOLD = 5;

export type InventoryStatus =
    | "outOfStock"
    | "lowStock"
    | "inStock";

export function getInventoryStatus(
    stockQuantity: number,
): InventoryStatus {
    if (stockQuantity <= 0) {
        return "outOfStock";
    }

    if (stockQuantity <= LOW_STOCK_THRESHOLD) {
        return "lowStock";
    }

    return "inStock";
}

export function inventoryStatusLabel(
    status: InventoryStatus,
): "Out of stock" | "Low stock" | "In stock" {
    switch (status) {
        case "outOfStock":
            return "Out of stock";
        case "lowStock":
            return "Low stock";
        default:
            return "In stock";
    }
}

export function inventoryStatusClass(
    status: InventoryStatus,
): string {
    switch (status) {
        case "outOfStock":
            return "border-rose-500/30 bg-rose-500/10 text-rose-300";
        case "lowStock":
            return "border-amber-500/30 bg-amber-500/10 text-amber-300";
        default:
            return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    }
}
