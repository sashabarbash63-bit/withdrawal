import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }) => {
  const { session, admin } = await authenticate.public.appProxy(request);

  if (!session || !admin) {
    return Response.json({ error: "Unable to verify shop" }, { status: 401 });
  }

  const formData = await request.formData();
  const orderNumber = (formData.get("orderNumber") || "").toString().trim();
  const email = (formData.get("email") || "").toString().trim().toLowerCase();
  const lastName = (formData.get("lastName") || "").toString().trim();

  if (!orderNumber || !email || !lastName) {
    return Response.json({ error: "Please fill in all fields" }, { status: 400 });
  }

  var normalizedOrderName = orderNumber;
  if (orderNumber.indexOf("#") !== 0) {
    normalizedOrderName = "#" + orderNumber;
  }

  var gqlQuery = "query FindOrder($query: String!) { orders(first: 1, query: $query) { edges { node { id name email customer { lastName } shippingAddress { lastName } } } } }";

  const response = await admin.graphql(gqlQuery, {
    variables: { query: "name:" + normalizedOrderName },
  });

  const data = await response.json();
  const order = data && data.data && data.data.orders && data.data.orders.edges[0] && data.data.orders.edges[0].node;

  if (!order) {
    return Response.json({ error: "Order not found" }, { status: 404 });
  }

  const orderEmail = order.email ? order.email.toLowerCase() : "";
  const custLastName = order.customer && order.customer.lastName ? order.customer.lastName.toLowerCase() : "";
  const shipLastName = order.shippingAddress && order.shippingAddress.lastName ? order.shippingAddress.lastName.toLowerCase() : "";

  const emailMatches = orderEmail === email;
  const lastNameMatches = custLastName === lastName.toLowerCase() || shipLastName === lastName.toLowerCase();

  if (!emailMatches || !lastNameMatches) {
    return Response.json(
      { error: "These details don't match the order. Please check the order number, email and last name" },
      { status: 400 }
    );
  }

  const existing = await db.withdrawalRequest.findFirst({
    where: {
      shop: session.shop,
      orderNumber: order.name,
      status: { not: "rejected" },
    },
  });

  if (existing) {
    return Response.json({ error: "A request for this order has already been submitted" }, { status: 409 });
  }

  await db.withdrawalRequest.create({
    data: {
      shop: session.shop,
      orderNumber: order.name,
      orderId: order.id,
      email: email,
      lastName: lastName,
      status: "pending",
    },
  });

  return Response.json({
    success: true,
    message: "Your request has been received. We'll contact you by email.",
  });
};