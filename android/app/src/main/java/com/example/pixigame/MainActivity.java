package com.example.pixigame;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Shows the launch screen's paper colour until the page has drawn itself, not a white flash. */
    @Override
    protected void load() {
        super.load();
        getBridge().getWebView().setBackgroundColor(getColor(R.color.paper));
    }
}
