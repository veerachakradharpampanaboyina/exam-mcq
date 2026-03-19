import "./globals.css";

export const metadata = {
  title: "MCQ Master - AI Powered Testing",
  description: "A premium MCQ platform for students and teachers",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  );
}
