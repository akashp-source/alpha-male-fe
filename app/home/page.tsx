import HomePage from "@/Components/Home/Homepage";
import GuestSignupPopup from "@/Components/user/GuestSignupPopup";
// 18+ popup removed from the homepage. To bring it back, restore this import
// and <AgeVerificationPopup /> below (the component is kept).
// import AgeVerificationPopup from "@/Components/user/AgeVerificationPopup";

export default function Home() {
    return (
        <>
            <GuestSignupPopup />
            <HomePage />
            {/* <AgeVerificationPopup /> */}
        </>
    )
}
