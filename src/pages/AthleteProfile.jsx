import { useState } from "react"
import { supabase } from "../lib/supabaseClient"
import ProfilePictureUpload from "@/components/ProfilePictureUpload"

export default function AthleteProfile() {
  const [photo, setPhoto] = useState(null)

  // Example: replace this with actual Supabase auth user ID
  const userId = "user-12345"

  const handleUpload = (file, url) => {
    setPhoto(url)
    console.log("Uploaded file:", file)
    console.log("Public URL:", url)
  }

  return (
    <div className="p-6 max-w-md mx-auto">
      <h1 className="text-xl font-bold mb-4">Athlete Profile</h1>

      <ProfilePictureUpload userId={userId} onUpload={handleUpload} />

      {photo && (
        <p className="mt-3 text-sm text-gray-600">
          Profile picture uploaded successfully!
        </p>
      )}
    </div>
  )
}
