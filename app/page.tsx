import EditableLink from "@/components/ui/editable-link";
import MeSection from "@/components/ui/page/me";
import { postsOrderedByDate } from "@/lib/posts";

export default function Home() {
  return (
    <main>
      <MeSection />
      <section className="mt-4">
        <h2 className="text-lg font-semibold mb-4">Recent posts</h2>
        <ol className="relative border-s border-gray-300">
          {postsOrderedByDate.map((post, ind) => (
            <li className="mb-4 ms-4" key={ind}>
              <div
                className={`absolute w-3 h-3 ${
                  ind === 0 ? "bg-[#ff2056]" : "bg-gray-200"
                } rounded-full mt-2 -start-1.5 border border-white`}
              ></div>
              <time
                className={`mb-1 text-sm leading-none ${
                  ind === 0 ? "text-[#ff2056]" : "text-gray-500"
                }`}
              >
                {post.time}
              </time>
              <h3 className="text-base font-serif text-gray-900">
                <EditableLink
                  href={post.url}
                  className="text-base font-serif text-gray-900"
                >
                  {post.title}
                </EditableLink>
              </h3>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
