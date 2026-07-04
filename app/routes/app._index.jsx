import { useLoaderData, useFetcher } from "react-router";
import {
  Page,
  Layout,
  Card,
  IndexTable,
  Badge,
  Text,
  Button,
} from "@shopify/polaris";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const requests = await db.withdrawalRequest.findMany({
    where: { shop: session.shop },
    orderBy: { createdAt: "desc" },
  });
  return { requests };
};

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const formData = await request.formData();
  const id = Number(formData.get("id"));
  const status = formData.get("status");

  await db.withdrawalRequest.update({
    where: { id },
    data: { status },
  });

  return { ok: true };
};

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};

const toneFor = (status) =>
  status === "approved" ? "success" : status === "rejected" ? "critical" : "attention";

export default function Index() {
  const { requests } = useLoaderData();
  const fetcher = useFetcher();

  const updateStatus = (id, status) => {
    fetcher.submit({ id: String(id), status }, { method: "post" });
  };

  const rows = requests.map((r, index) => (
    <IndexTable.Row id={String(r.id)} key={r.id} position={index}>
      <IndexTable.Cell>{r.orderNumber}</IndexTable.Cell>
      <IndexTable.Cell>{r.email}</IndexTable.Cell>
      <IndexTable.Cell>{r.lastName}</IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={toneFor(r.status)}>{r.status}</Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>{new Date(r.createdAt).toLocaleString()}</IndexTable.Cell>
      <IndexTable.Cell>
        <Button size="slim" onClick={() => updateStatus(r.id, "approved")}>
          Approve
        </Button>{" "}
        <Button size="slim" tone="critical" onClick={() => updateStatus(r.id, "rejected")}>
          Reject
        </Button>
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  return (
    <Page title="Return requests">
      <Layout>
        <Layout.Section>
          <Card padding="0">
            <IndexTable
              resourceName={{ singular: "request", plural: "requests" }}
              itemCount={requests.length}
              headings={[
                { title: "Order number" },
                { title: "Email" },
                { title: "Last name" },
                { title: "Status" },
                { title: "Date" },
                { title: "Actions" },
              ]}
              selectable={false}
            >
              {rows}
            </IndexTable>
            {requests.length === 0 && (
              <div style={{ padding: 16 }}>
                <Text as="p" tone="subdued">
                  No requests yet.
                </Text>
              </div>
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}