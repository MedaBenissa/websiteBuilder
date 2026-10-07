import { useI18n } from "../../i18n/I18nProvider";

import {
    getInventoryStatus,
    inventoryStatusClass,
    inventoryStatusLabel,
} from "../../utils/inventoryStatus";

interface InventoryStatusBadgeProps {
    stockQuantity: number;
}

export default function InventoryStatusBadge({
    stockQuantity,
}: InventoryStatusBadgeProps) {
    const { t } = useI18n();
    const inventoryStatus = getInventoryStatus(stockQuantity);

    return (
        <span
            className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${inventoryStatusClass(
                inventoryStatus,
            )}`}
        >
            {t(inventoryStatusLabel(inventoryStatus))}
        </span>
    );
}
