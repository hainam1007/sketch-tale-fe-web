import { useState } from "react";
import { Plus, User } from "@phosphor-icons/react";
import { characterCategoryLabel } from "../utils/characterCategory";

export default function CharacterShelf({
  roles,
  pageId,
  assets,
  disabled,
  add,
}) {
  const [term, setTerm] = useState("");
  const available = roles.filter(
    (role) => !role.slots?.some((slot) => slot.pageId === pageId),
  );
  if (!available.length) return null;
  const matching = available.filter((role) =>
    role.name
      .toLocaleLowerCase("vi")
      .includes(term.trim().toLocaleLowerCase("vi")),
  );
  return (
    <section className="studio-shelf">
      <h3>Trong truyện · {available.length} chưa đặt</h3>
      {available.length > 5 && (
        <input
          type="search"
          aria-label="Tìm nhân vật"
          placeholder="Tìm nhân vật"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      )}
      {matching.length === 0 && <p>Không tìm thấy nhân vật.</p>}
      {matching.map((role) => {
        const src =
          assets.find((a) => a.id === role.defaultAssetId)?.url ||
          role.defaultAssetUrl;
        return (
          <button
            key={role.id}
            type="button"
            title={"Thêm " + role.name + " vào trang"}
            disabled={disabled}
            onClick={() => add(role)}
          >
            {src ? <img loading="lazy" src={src} alt="" /> : <User size={24} />}
            <span>
              <strong>{role.name}</strong>
              <small>
                {[
                  characterCategoryLabel(role.category),
                  role.canFly && "Bay",
                  role.canSwim && "Bơi",
                  role.custom && "Có thể thay",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </small>
            </span>
            <Plus size={16} />
          </button>
        );
      })}
    </section>
  );
}
