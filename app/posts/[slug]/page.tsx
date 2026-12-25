import MDX from "@/components/ui/mdx";
import { Suspense } from "react";
import { PostOverview } from "@/lib/types";
import { allPosts } from "content-collections";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ slug: string }>;
}

export default function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <article>
      <Suspense>
        <Slug params={params} />
      </Suspense>
    </article>
  );
}

async function Slug({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = (allPosts as PostOverview[]).find((p) => p.hashCode === slug);
  if (!post) {
    notFound();
  }
  return (
    <>
      <h1 className="font-bold mb-4 text-2xl">{post.title}</h1>
      <p className="my-4 text-[#999]" title={post.date}>
        Posted on {post.time}
        <span className="tag-link ml-2">{post.category}</span>
      </p>
      <MDX code={post.mdx} />
    </>
  );
}

export const generateStaticParams = async () => {
  return (allPosts as PostOverview[]).map((post) => ({
    slug: post.hashCode,
  }));
};

export const generateMetadata = async ({ params }: Props) => {
  const { slug } = await params;
  const post = (allPosts as PostOverview[]).find((p) => p.hashCode === slug);
  if (!post) {
    return;
  }

  return {
    title: post.title,
    description: post.description,
  };
};
