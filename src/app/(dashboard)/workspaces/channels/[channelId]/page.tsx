import ChannelChatRoom from "@/components/channels/ChannelChatRoom";

export default async function ChannelPage({
  params,
}: {
  params: Promise<{ channelId: string }>;
}) {
  const { channelId } = await params;

  return (
    <div className="mx-auto max-w-5xl">
      <ChannelChatRoom channelId={channelId} />
    </div>
  );
}