import Header from "../header";

export default function MeSection() {
  return (
    <section>
      <p className="text-base font-serif mb-6 text-gray-900">
        I am a developer who appreciates clean, minimal aesthetics. I focus on
        creating functional, elegant solutions that solve real problems while
        maintaining simplicity and usability.
      </p>
      <p className="text-base font-serif mb-6 text-gray-900">
        I believe that what we create is the only thing that remains — a trace
        of our existence. Every line of code, every interface, every project is
        a small piece of humanity preserved in the digital realm.
        <br />
        I&apos;m driven by the desire to leave something meaningful behind.
        Whether it&apos;s a tool that helps someone work more efficiently, an
        experience that brings joy, or simply code that stands the test of time,
        I want my creations to have purpose and longevity.
      </p>
      <div className="text-base font-serif mb-6 text-gray-900">
        You can find some of these traces here:
        <Header />
      </div>
    </section>
  );
}
