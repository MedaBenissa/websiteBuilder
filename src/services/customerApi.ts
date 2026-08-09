import {
    authenticatedRequest,
    type GetTokenFunction,
} from "./apiClient";

export interface Customer {
    id: number;
    merchantId: number;
    name: string;
    email: string;
    phone: string | null;
    orderCount: number;
    createdAt: string;
    updatedAt: string;
}

export interface CustomerPageResponse {
    content: Customer[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
    hasNext: boolean;
    hasPrevious: boolean;
}

export interface CreateCustomerRequest {
    name: string;
    email: string;
    phone?: string | null;
}

export interface UpdateCustomerRequest {
    name?: string;
    email?: string;
    phone?: string | null;
}

function customerPath(
    merchantId: number,
    suffix = "",
): string {
    return `/api/v1/merchants/${merchantId}/customers${suffix}`;
}

export async function getCustomers(
    getToken: GetTokenFunction,
    merchantId: number,
    page = 0,
    size = 20,
    search = "",
): Promise<CustomerPageResponse> {
    const parameters = new URLSearchParams({
        page: page.toString(),
        size: size.toString(),
    });

    const normalizedSearch = search.trim();

    if (normalizedSearch) {
        parameters.set("search", normalizedSearch);
    }

    return authenticatedRequest<CustomerPageResponse>(
        getToken,
        `${customerPath(merchantId)}?${parameters.toString()}`,
    );
}

export async function getAllCustomers(
    getToken: GetTokenFunction,
    merchantId: number,
    search = "",
): Promise<Customer[]> {
    const pageSize = 100;
    const firstPage = await getCustomers(
        getToken,
        merchantId,
        0,
        pageSize,
        search,
    );
    const customers = [...firstPage.content];

    for (let page = 1; page < firstPage.totalPages; page += 1) {
        const response = await getCustomers(
            getToken,
            merchantId,
            page,
            pageSize,
            search,
        );
        customers.push(...response.content);
    }

    return customers;
}

export async function getCustomer(
    getToken: GetTokenFunction,
    merchantId: number,
    customerId: number,
): Promise<Customer> {
    return authenticatedRequest<Customer>(
        getToken,
        customerPath(
            merchantId,
            `/${customerId}`,
        ),
    );
}

export async function createCustomer(
    getToken: GetTokenFunction,
    merchantId: number,
    request: CreateCustomerRequest,
): Promise<Customer> {
    return authenticatedRequest<Customer>(
        getToken,
        customerPath(merchantId),
        {
            method: "POST",
            body: JSON.stringify(request),
        },
    );
}

export async function updateCustomer(
    getToken: GetTokenFunction,
    merchantId: number,
    customerId: number,
    request: UpdateCustomerRequest,
): Promise<Customer> {
    return authenticatedRequest<Customer>(
        getToken,
        customerPath(
            merchantId,
            `/${customerId}`,
        ),
        {
            method: "PATCH",
            body: JSON.stringify(request),
        },
    );
}

export async function deleteCustomer(
    getToken: GetTokenFunction,
    merchantId: number,
    customerId: number,
): Promise<void> {
    return authenticatedRequest<void>(
        getToken,
        customerPath(
            merchantId,
            `/${customerId}`,
        ),
        {
            method: "DELETE",
        },
    );
}
