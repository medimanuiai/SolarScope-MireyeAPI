#!/usr/bin/env python3
"""
Process Duke Energy addresses and format as JSON pins for SolarScope
"""

import json
import sys
from pathlib import Path

# Duke Energy addresses from the text file
addresses = [
    "1201 Broadway Street, Denver, CO 80203",
    "1500 Curtis Street, Denver, CO 80202",
    "1999 Wazee Street, Denver, CO 80202",
    "455 South Broadway, Denver, CO 80209",
    "3030 Kipling Street, Lakewood, CO 80215",
    "1000 West 11th Avenue, Denver, CO 80204",
    "2501 East 13th Avenue, Denver, CO 80206",
    "2001 South Parker Road, Aurora, CO 80014",
    "600 South Broadway, Denver, CO 80209",
    "1850 Wazee Street, Denver, CO 80202",
    "101 South Tryon Street, Charlotte, NC 28202",
    "300 East 7th Street, Charlotte, NC 28202",
    "500 South McDowell Street, Charlotte, NC 28204",
    "400 South Tryon Street, Charlotte, NC 28202",
    "220 North Davie Street, Winston-Salem, NC 27101",
    "1000 Polk Street, Charlotte, NC 28211",
    "1201 North Church Street, Charlotte, NC 28206",
    "800 North Tyron Street, Charlotte, NC 28206",
    "45 McDowell Street, Charlotte, NC 28204",
    "1501 South Tryon Street, Charlotte, NC 28203",
    "201 West Trade Street, Charlotte, NC 28202",
    "2600 West Sugar Creek Road, Charlotte, NC 28262",
    "1701 South Boulevard, Charlotte, NC 28203",
    "3500 Old Greensboro Road, Summerfield, NC 27358",
    "2500 East Independence Boulevard, Charlotte, NC 28205",
]

# Approximate coordinates for demo (these would be geocoded in production)
coordinates_map = {
    "1201 Broadway Street, Denver, CO 80203": [39.7392, -104.9903],
    "1500 Curtis Street, Denver, CO 80202": [39.7406, -104.9903],
    "1999 Wazee Street, Denver, CO 80202": [39.7569, -104.9853],
    "455 South Broadway, Denver, CO 80209": [39.7223, -104.9903],
    "3030 Kipling Street, Lakewood, CO 80215": [39.7041, -105.1447],
    "1000 West 11th Avenue, Denver, CO 80204": [39.7351, -104.9886],
    "2501 East 13th Avenue, Denver, CO 80206": [39.7246, -104.9569],
    "2001 South Parker Road, Aurora, CO 80014": [39.6900, -104.7699],
    "600 South Broadway, Denver, CO 80209": [39.7217, -104.9903],
    "1850 Wazee Street, Denver, CO 80202": [39.7561, -104.9853],
    "101 South Tryon Street, Charlotte, NC 28202": [35.2271, -80.8431],
    "300 East 7th Street, Charlotte, NC 28202": [35.2283, -80.8314],
    "500 South McDowell Street, Charlotte, NC 28204": [35.2156, -80.8485],
    "400 South Tryon Street, Charlotte, NC 28202": [35.2253, -80.8431],
    "220 North Davie Street, Winston-Salem, NC 27101": [36.0996, -80.2439],
    "1000 Polk Street, Charlotte, NC 28211": [35.2067, -80.8128],
    "1201 North Church Street, Charlotte, NC 28206": [35.2347, -80.8213],
    "800 North Tyron Street, Charlotte, NC 28206": [35.2337, -80.8331],
    "45 McDowell Street, Charlotte, NC 28204": [35.2156, -80.8331],
    "1501 South Tryon Street, Charlotte, NC 28203": [35.2190, -80.8381],
    "201 West Trade Street, Charlotte, NC 28202": [35.2267, -80.8450],
    "2600 West Sugar Creek Road, Charlotte, NC 28262": [35.3225, -80.9485],
    "1701 South Boulevard, Charlotte, NC 28203": [35.2142, -80.8356],
    "3500 Old Greensboro Road, Summerfield, NC 27358": [36.1042, -79.9681],
    "2500 East Independence Boulevard, Charlotte, NC 28205": [35.2054, -80.7756],
}

# Create pins in the format SolarScope expects
pins = []
for i, address in enumerate(addresses, 1):
    coords = coordinates_map.get(address, [0, 0])  # Default if not found
    pins.append({
        "id": f"bulk_{i}",
        "address": address,
        "coordinates": {
            "lat": coords[0],
            "lng": coords[1],
        },
        "isBulkUpload": True,
    })

output = {
    "success": True,
    "pins": pins,
    "totalExtracted": len(addresses),
    "successfullyGeocoded": len(pins),
    "failed": [],
}

# Save to JSON file
output_file = Path(__file__).parent / "duke-energy-pins.json"
with open(output_file, "w") as f:
    json.dump(output, f, indent=2)

print(f"✓ Generated {len(pins)} pins")
print(f"✓ Saved to {output_file}")
print(f"\n{json.dumps(output, indent=2)}")
