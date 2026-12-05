// CodeSnippets: one connection written four ways, as a console shows it
// after it issues an API key. The values are examples.
import React from 'react';
import { CodeSnippets } from '../../src/components/CodeSnippets';

const DIR = 'https://directory.example.com';

export default (
    <div style={{ maxWidth: 560 }}>
        <CodeSnippets
            label="Connect"
            snippets={[
                { id: 'cli', label: 'statefs CLI', code: `statefs login --api-key --directory ${DIR} --tenant acme\nstatefs whoami`, note: 'Paste the key when the CLI asks for it.' },
                { id: 'python', label: 'Python', code: `import os\nfrom statefs_client import Client\n\nclient = Client("${DIR}", api_key=os.environ["STATEFS_API_KEY"], tenant="acme")\nns = client.create_namespace()\nclient.append(ns, [{"event": "hello"}])\nprint(list(client.scan(ns)))` },
                { id: 'go', label: 'Go', code: `c := client.New("${DIR}", "", nil)\nc.Credentials = client.Credentials{APIKey: os.Getenv("STATEFS_API_KEY"), Tenant: "acme"}` },
                { id: 'curl', label: 'curl', code: `curl -s ${DIR}/api/v1/cluster/namespaces -H "Authorization: Bearer $TOKEN"` },
            ]}
        />
    </div>
);
