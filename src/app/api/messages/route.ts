
import { getCurrentUser } from "@/lib/auth";
import { bodyOf, fail, messageOf, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";


export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);

  const { searchParams } = new URL(request.url);
  const withUser = searchParams.get("with");

  const where = withUser
    ? {
        OR: [
          { senderId: user.id, recipientId: withUser },
          { senderId: withUser, recipientId: user.id }
        ]
      }
    : {
        OR: [
          { senderId: user.id },
          { recipientId: user.id }
        ]
      };

  const messages = await prisma.message.findMany({
    where,
    include: {
      sender: {
        select: { id: true, name: true, role: true }
      },
      recipient: {
        select: { id: true, name: true, role: true }
      },
      listing: {
        select: { id: true, title: true }
      }
    },
    orderBy: { createdAt: "asc" },
    take: 200
  });

  return ok({ messages });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sign in required.", 401);

  try {
    const body = await bodyOf<{
      recipientId: string;
      listingId?: string;
      content: string;
    }>(request);

    const content = String(body.content || "").trim();

    if (!body.recipientId || !content || content.length > 2000) {
      return fail("Enter a message (maximum 2,000 characters).");
    }

    if (body.recipientId === user.id) {
      return fail("You cannot message yourself.");
    }

    const recipient = await prisma.user.findFirst({
      where: {
        id: body.recipientId,
        isActive: true
      }
    });

    if (!recipient) return fail("Recipient not found.", 404);

    if (body.listingId) {
      const listing = await prisma.listing.findUnique({
        where: { id: body.listingId }
      });

      if (
        !listing ||
        (listing.providerId !== user.id &&
          listing.providerId !== body.recipientId)
      ) {
        return fail("A listing conversation must include its supplier.", 403);
      }
    }

    const message = await prisma.message.create({
      data: {
        senderId: user.id,
        recipientId: recipient.id,
        listingId: body.listingId || null,
        content
      },
      include: {
        sender: {
          select: { id: true, name: true }
        },
        recipient: {
          select: { id: true, name: true }
        }
      }
    });

   const conversationKey = `message:${recipient.id}:${user.id}`;

await prisma.notification.upsert({
  where: {
    conversationKey
  },
  update: {
    title: `New message from ${user.name}`,
    message: content.slice(0, 100),
    readAt: null,
    createdAt: new Date()
  },
  create: {
    userId: recipient.id,
    title: `New message from ${user.name}`,
    message: content.slice(0, 100),
    conversationKey
  }
});

    return ok({ message }, 201);
  } catch (error) {
    return fail(messageOf(error), 400);
  }
}
