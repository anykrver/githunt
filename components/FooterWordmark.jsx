export default function FooterWordmark() {
  return (
    <div
      className="pointer-events-none relative overflow-hidden pt-2 pb-4 max-sm:pb-3"
      data-footer-wordmark=""
      aria-hidden="true"
    >
      <div className="footer-wordmark relative mx-auto w-full max-w-[1264px] px-8 max-sm:px-4">
        <div className="footer-wordmark-text select-none text-center">
          <span className="block">Githunt</span>
        </div>
      </div>
    </div>
  );
}
