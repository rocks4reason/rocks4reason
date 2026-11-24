
import React from "react";

const About = () => (
  <div className="container min-h-[70vh] max-w-3xl px-4 py-14">
    <p className="mb-3 text-sm font-bold uppercase tracking-[0.14em] text-accent">Westfield High School</p>
    <h1 className="mb-5 text-3xl font-bold text-foreground md:text-4xl">About Rocks for a Reason</h1>
    <p className="mb-7 text-lg leading-relaxed text-muted-foreground">
      Rocks for a Reason is a student-led initiative at Westfield High School that encourages students in grades 9–12 to take part in volunteer work by making opportunities and hour tracking easier to access.
    </p>
    <ul className="mb-8 space-y-3 border-y border-border py-6 text-foreground">
      <li>This website lets students browse volunteer opportunities and record their service hours.</li>
      <li>Students can follow submissions through review and keep track of approved and school hours.</li>
      <li>Students can also find and join clubs. School staff and approved organizers can manage opportunities, review hours, and export records.</li>
    </ul>
  </div>
);

export default About;
