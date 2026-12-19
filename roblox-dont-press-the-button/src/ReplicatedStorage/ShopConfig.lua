-- DON'T PRESS THE BUTTON
-- ShopConfig (ModuleScript, ReplicatedStorage)
-- Liste des objets de la boutique, partagée entre le serveur et les joueurs.
--
-- Les textes et les prix sont dans ShopItems.json.
-- Les numéros Roblox des produits sont dans ProductIds.json
-- (0 = pas encore créé : l'achat en Robux est alors désactivé).

local ShopItems = require(script.Parent:WaitForChild("ShopItems"))
local ProductIds = require(script.Parent:WaitForChild("ProductIds"))

local ShopConfig = {}

ShopConfig.Items = ShopItems
ShopConfig.ByKey = {}

for _, item in ipairs(ShopItems) do
	ShopConfig.ByKey[item.Key] = item

	if item.Kind == "Consumable" then
		-- Developer Product : peut être acheté plusieurs fois
		item.ProductId = ProductIds.DeveloperProducts[item.Key] or 0
	else
		-- Game Pass : acheté une seule fois, gardé pour toujours
		item.PassId = ProductIds.GamePasses[item.Key] or 0
	end
end

function ShopConfig.getItem(key)
	return ShopConfig.ByKey[key]
end

return ShopConfig
